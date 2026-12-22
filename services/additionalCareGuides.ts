import type { CareGuideData } from './careGuides';
export const EXTRA_GUIDE_TITLES:Record<string,string>={formula:'Preparar un biberón',milk_storage:'Conservar leche extraída'};
export const ADDITIONAL_GUIDES:Record<string,CareGuideData>={
 formula:{intro:'La fórmula en polvo y la lista para tomar se preparan de forma distinta. Si tu bebé nació antes de término o tiene necesidades médicas, sigue las indicaciones de su equipo sanitario.',sections:[
  {title:'Preparar el entorno',text:'Lávate las manos, limpia la superficie y utiliza biberón y tetina limpios y esterilizados. Comprueba el envase, la caducidad y las instrucciones del producto.'},
  {title:'Fórmula en polvo',text:'El polvo no es estéril. La OMS y el NHS recomiendan reconstituirlo con agua potable hervida que siga al menos a 70 °C al mezclar. Pon primero la cantidad exacta de agua y después el polvo medido según el envase. Enfría el biberón antes de ofrecerlo y comprueba la temperatura. Si las instrucciones de una fórmula especial difieren, consulta con su equipo antes de prepararla.'},
  {title:'Lista para tomar',text:'No añadas agua a una fórmula lista para tomar. Respeta las instrucciones de apertura y conservación del envase.'},
  {title:'Qué evitar',text:'No cambies la proporción de polvo y agua ni añadas cereales, azúcar o miel. No uses microondas. No añadas polvo directamente a leche materna. Prepara una toma cada vez y desecha la fórmula que quede tras la toma.'},
  {title:'A su ritmo',text:'Acompaña al bebé durante la toma; no lo fuerces a terminar. Lo anotado en Nanapp no calcula cuánto debe beber.'}
 ],sources:[{title:'OMS · Preparación segura de fórmula en polvo',url:'https://www.who.int/publications/i/item/9789241595414'},{title:'NHS · Preparar fórmula',url:'https://www.nhs.uk/baby/breastfeeding-and-bottle-feeding/bottle-feeding/making-up-baby-formula/'}]},
 milk_storage:{intro:'Orientaciones para leche materna extraída en casa. Para prematuros, bebés ingresados o con necesidades médicas, confirma las condiciones con su equipo.',sections:[
  {title:'Antes de guardar',text:'Lávate las manos y utiliza recipientes limpios aptos para alimentos o bolsas específicas para leche materna. Etiqueta con la fecha y hora de extracción y limpia el material del extractor.'},
  {title:'Leche recién extraída',text:'Como orientación de los CDC: hasta cuatro horas a 25 °C o menos, hasta cuatro días en frigorífico a 4 °C o menos. En congelador a −18 °C o menos, preferiblemente usar en seis meses; hasta doce meses es aceptable. Son condiciones distintas: no se suman plazos para prolongar la conservación.'},
  {title:'Al descongelar o calentar',text:'Descongela en el frigorífico o con agua templada, sin microondas. Si se descongela en frigorífico, úsala en las 24 horas desde que termina de descongelarse. Una vez templada o a temperatura ambiente, úsala en dos horas. No vuelvas a congelarla.'},
  {title:'Después de una toma',text:'La leche sobrante del biberón debe utilizarse dentro de las dos horas posteriores a que el bebé termine; después, deséchala. Si no conoces las condiciones de conservación, pide orientación y no des por segura la leche por una fecha de Nanapp.'}
 ],sources:[{title:'CDC · Leche materna: conservación y preparación',url:'https://www.cdc.gov/breastfeeding/breast-milk-preparation-and-storage/handling-breastmilk.html'}]},
};
