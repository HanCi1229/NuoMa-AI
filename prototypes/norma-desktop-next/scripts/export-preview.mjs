import {readFileSync,writeFileSync} from 'node:fs';
let html=readFileSync('dist/index.html','utf8');
html=html.replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/,(_,src)=>'<script type="module">'+readFileSync('dist'+src,'utf8').replaceAll('</script','<\\/script')+'</script>').replace(/<link[^>]*href="([^"]+\.css)"[^>]*>/,(_,src)=>'<style>'+readFileSync('dist'+src,'utf8')+'</style>');
for(const file of ['lake.jpg','forest.jpg','norma-fox.png'])html=html.replaceAll('/assets/'+file,'data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+readFileSync('public/assets/'+file).toString('base64'));
writeFileSync('NORMA-新版预览.html',html);console.log('Exported self-contained offline HTML');
