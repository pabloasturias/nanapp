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
        assert.ok(data);assert.equal(channels,1);assert.equal(width,16);assert.ok(data.length/(rate*2)>9);
        let squared=0,peak=0;for(let i=0;i<data.length;i+=2){const value=data.readInt16LE(i)/32768;squared+=value*value;peak=Math.max(peak,Math.abs(value));}
        const rms=Math.sqrt(squared/(data.length/2));assert.ok(20*Math.log10(rms)<-23.9,`${name} RMS`);assert.ok(peak<=.701,`${name} peak`);
        const hash=crypto.createHash('sha256').update(bytes).digest('hex');
        if(name!=='pink_noise.wav'){assert.equal(hashes.has(hash),false,`Duplicate sound: ${name} and ${hashes.get(hash)}`);hashes.set(hash,name);}
    }
    assert.equal(names.length,17);
});
