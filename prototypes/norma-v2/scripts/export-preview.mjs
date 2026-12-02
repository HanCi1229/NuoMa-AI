import {readFileSync,writeFileSync} from 'node:fs';
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const out=html.replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/,(_,src)=>'<script type="module">'+readFileSync(new URL('../dist'+src,import.meta.url),'utf8').replaceAll('</script','<\\/script')+'</script>').replace(/<link[^>]*href="([^"]+\.css)"[^>]*>/,(_,src)=>'<style>'+readFileSync(new URL('../dist'+src,import.meta.url),'utf8')+'</style>');
writeFileSync(new URL('../NORMA-V2.0-预览.html',import.meta.url),out);
console.log('Offline preview exported.');
