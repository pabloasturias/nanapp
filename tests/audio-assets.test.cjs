const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
test('prepared WAV loops have headroom, controlled RMS and distinct catalogue variants',()=>{
    const directory=path.resolve(__dirname,'../public/sounds');
    const names=fs.readdirSync(directory).filter(name=>name.endsWith('.wav'));
    const hashes=new Map();
    for(const name of names){
        const bytes=fs.readFileSync(path.join(directory,name));
        assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WAVE');
        let position=12,data,rate,channels,width;
        while(position+8<=bytes.length){const kind=bytes.toString('ascii',position,position+4),length=bytes.readUInt32LE(position+4);if(kind==='fmt '){channels=bytes.readUInt16LE(position+10);rate=bytes.readUInt32LE(position+12);width=bytes.readUInt16LE(position+22);}if(kind==='data')data=bytes.subarray(position+8,position+8+length);position+=8+length+(length%2);}
        assert.ok(data);assert.equal(channels,1);assert.equal(width,16);assert.equal(rate,32000);assert.equal(data.length/(rate*2),24);
        let squared=0,peak=0;for(let i=0;i<data.length;i+=2){const value=data.readInt16LE(i)/32768;squared+=value*value;peak=Math.max(peak,Math.abs(value));}
        const rms=Math.sqrt(squared/(data.length/2));assert.ok(20*Math.log10(rms)<-15.9,`${name} RMS`);assert.ok(peak<=.805,`${name} peak`);
        let sum=0,steps=0;for(let i=0;i<data.length;i+=2){sum+=data.readInt16LE(i)/32768;if(i)steps+=((data.readInt16LE(i)-data.readInt16LE(i-2))/32768)**2;}
        assert.ok(Math.abs(sum/(data.length/2))<.00001,`${name} DC offset`);
        const join=Math.abs(data.readInt16LE(0)-data.readInt16LE(data.length-2))/32768;
        assert.ok(join/Math.sqrt(steps/(data.length/2-1))<3,`${name} loop seam`);
        const hash=crypto.createHash('sha256').update(bytes).digest('hex');
        if(name!=='pink_noise.wav'){assert.equal(hashes.has(hash),false,`Duplicate sound: ${name} and ${hashes.get(hash)}`);hashes.set(hash,name);}
    }
    assert.equal(names.length,17);
});

// Independent Welch/FFT checks catch a replaced or wrongly labelled noise file.
function fftPower(signal){
    const n=signal.length,real=Float64Array.from(signal),imag=new Float64Array(n);
    for(let i=1,j=0;i<n;i++){let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[real[i],real[j]]=[real[j],real[i]];}
    for(let length=2;length<=n;length*=2){const angle=-2*Math.PI/length;
        for(let start=0;start<n;start+=length)for(let j=0;j<length/2;j++){
            const a=start+j,b=a+length/2,c=Math.cos(angle*j),s=Math.sin(angle*j);
            const re=real[b]*c-imag[b]*s,im=real[b]*s+imag[b]*c;
            real[b]=real[a]-re;imag[b]=imag[a]-im;real[a]+=re;imag[a]+=im;
        }
    }
    return real.slice(0,n/2+1).map((value,index)=>value*value+imag[index]*imag[index]);
}

test('white, pink and brown noises retain their distinct spectral slopes',()=>{
    for(const [name,expected] of [['white_noise',0],['waves',-3],['brown_noise',-6]]){
        const bytes=fs.readFileSync(path.resolve(__dirname,`../public/sounds/${name}.wav`));
        const pcm=bytes.subarray(44),size=8192,power=new Float64Array(size/2+1);
        for(let frame=0;frame<8;frame++){
            const start=Math.floor(frame*(pcm.length/2-size)/7);
            const signal=Float64Array.from({length:size},(_,index)=>pcm.readInt16LE((start+index)*2)/32768*(.5-.5*Math.cos(2*Math.PI*index/(size-1))));
            const spectrum=fftPower(signal);for(let i=0;i<power.length;i++)power[i]+=spectrum[i];
        }
        const points=[];for(let i=1;i<power.length;i++){const frequency=i*32000/size;if(frequency>=200&&frequency<=3000)points.push([Math.log2(frequency),10*Math.log10(power[i])]);}
        const mean=column=>points.reduce((sum,point)=>sum+point[column],0)/points.length;
        const mx=mean(0),my=mean(1),slope=points.reduce((sum,[x,y])=>sum+(x-mx)*(y-my),0)/points.reduce((sum,[x])=>sum+(x-mx)**2,0);
        assert.ok(Math.abs(slope-expected)<.65,`${name}: ${slope.toFixed(2)} dB/oct`);
    }
});

test('the acoustic report matches shipped masters and maintains balanced weighted levels',()=>{
    const report=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../scratch/audio-review-2026-10-31.json'),'utf8'));
    const main=[];
    for(const {file,before,after} of report.tracks){
        assert.ok(Math.abs(after.k_weighted_db_estimate-before.k_weighted_db_estimate-8)<.02,`${file} high-volume headroom`);
        const bytes=fs.readFileSync(path.resolve(__dirname,'../public/sounds',file));
        assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),after.sha256);
        assert.ok(after.interpolated_peak_4x<=.805,`${file} interpolated peak`);
        if(!['heartbeat.wav','lullaby.wav','night_crickets.wav'].includes(file))main.push(after.k_weighted_db_estimate);
    }
    assert.ok(Math.max(...main)-Math.min(...main)<.5);
    const music=report.tracks.find(track=>track.file==='lullaby.wav');
    assert.equal(music.after.near_silent_100ms_blocks_fraction,0);
});
