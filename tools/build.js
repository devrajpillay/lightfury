// The browser needs only the resulting single HTML file. No runtime dependencies.
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const read=p=>fs.readFileSync(p,'utf8');
let js=['math','shaders','render','terrain','world','expedition','wildlife','rider','equipment','effects','audio','game','ui','locker']
  .map(name=>read('src/'+name+'.js')).join('\n');
const licenses=['anton','barlow','barlowcondensed'].map(font=>read('assets/'+font+'-OFL.txt')).join('\n');
const page=read('src/index.html').replace('</head>',()=>'<!-- Embedded typeface licenses\n'+licenses+'\n-->\n</head>').replace('/*STYLE*/',()=>read('src/style.css'))
  .replace('/*GAME*/',()=>js).replace(/ASSET\(([^)]+)\)/g,(_,file)=>{
    const kind={jpg:'image/jpeg',webp:'image/webp',ttf:'font/ttf'}[file.split('.')[1]];
    return 'data:'+kind+';base64,'+fs.readFileSync('assets/'+file).toString('base64');
  });
fs.writeFileSync('index.html',page);
