// All requests are same-origin to the local Python process, never a remote inference provider.
const $=id=>document.getElementById(id);
const stages={voice:"Tạo giọng nói",scene:"Dựng cảnh 3D",compose:"Ghép phim, nhạc và phụ đề",verify:"Kiểm tra MP4"};
export function connectExport({getProject,getLine}){
 let token=null,active=null,timer=null,busy=false;
 const dialog=$("render-dialog"),stage=$("render-stage"),log=$("render-log"),progress=$("render-progress");
 function controls(){$("render-start").disabled=!token||busy;$("voice-preview").disabled=!token||busy}
 function clearMedia(){for(const id of ["render-video","render-audio"]){const m=$(id);m.pause();m.removeAttribute("src");m.load();m.hidden=true}$("render-links").replaceChildren()}
 function showJob(j){
  active=j.id;busy=j.state==="running";controls();progress.hidden=!busy;stage.textContent=busy?((j.logs.filter(l=>l.startsWith("LC_SCENE:")).at(-1)?.slice(9)||"")+" · Đang "+(stages[j.stage]||"xử lý").toLowerCase()+"…").replace(/^ · /,""):j.state==="success"?"Hoàn thành · đã kiểm tra kết quả":"Thất bại · xem thông báo bên dưới";
  log.hidden=false;log.textContent=j.logs.join("\n");log.scrollTop=log.scrollHeight;
  if(j.state==="success"){
   clearMedia();const prefix="/studio-local/jobs/"+j.id+"/";
   const media=$(j.kind==="film"?"render-video":"render-audio");media.src=prefix+(j.kind==="film"?"lamchoi-film.mp4":"sample.wav");media.hidden=false;
   for(const name of j.files){const a=document.createElement("a");a.href=prefix+name;a.download=name;a.textContent="Tải "+name;$("render-links").append(a)}
  }
  if(busy){clearTimeout(timer);timer=setTimeout(poll,1000)}
 }
 async function poll(){try{const r=await fetch("/studio-local/jobs/"+active,{cache:"no-store"});if(!r.ok)throw Error("Không đọc được tiến trình");showJob(await r.json())}catch(e){stage.textContent=e.message+" · mở lại hộp thoại để kết nối";token=null;busy=false;controls()}}
 async function connect(){
  clearTimeout(timer);
  try{const r=await fetch("/studio-local/status",{cache:"no-store"});if(!r.ok)throw Error();const data=await r.json();if(data.service!=="lamchoi-local-v1")throw Error();token=data.token;$("local-state").textContent="Đã kết nối máy chủ Làm Chơi trên máy này";if(data.active)showJob(data.active);else if(active)await poll();else{busy=false;controls()}}
  catch(e){token=null;busy=false;controls();$("local-state").textContent="Bản xem thử chỉ có đồ họa. Để tạo giọng hoặc MP4, chạy python studio.py serve từ repo đã cài đủ thư viện."}
 }
 async function start(kind){
  if(busy||!token)return;
  try{
   const body={precision:$("render-precision").value,allowModelDownload:$("model-download").checked,...(kind==="film"?{project:getProject(),quality:$("render-quality").value}:getLine())};
   clearMedia();busy=true;controls();stage.textContent="Đang gửi dự án tới tiến trình cục bộ…";progress.hidden=false;log.hidden=true;
   const r=await fetch("/studio-local/"+kind,{method:"POST",headers:{"Content-Type":"application/json","X-LC-Token":token},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error(data.error||"Không khởi động được");showJob(data);
  }catch(e){busy=false;controls();progress.hidden=true;stage.textContent=e.message}
 }
 $("film-export").onclick=()=>{if(!dialog.open)dialog.showModal();connect()};
 $("render-close").onclick=()=>dialog.close();
 $("render-start").onclick=()=>start("film");
 $("voice-preview").onclick=()=>start("voice");
}
