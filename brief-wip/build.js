const fs=require('fs');
const css=fs.readFileSync(__dirname+'/brief.css','utf8');
if(/[`\\]|\$\{/.test(css)) throw new Error('css has bad chars');
let js=fs.readFileSync(__dirname+'/brief.js','utf8').replace('`__CSS__`','`'+css+'`');
if(/<\/script/i.test(js)) throw new Error('script tag inside');
fs.writeFileSync(__dirname+'/479.old','</body>\n\n</html>');
fs.writeFileSync(__dirname+'/479.new','<script id="lbBriefJs">\n'+js+'</script>\n</body>\n\n</html>');
console.log('ok',js.length);
