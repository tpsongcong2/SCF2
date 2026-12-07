/* ─── FIRST ADMIN SETUP ─── */
function InitialAdminSetup({onSetup}){
  const[username,setUsername]=useState('admin');
  const[password,setPassword]=useState('');
  const[confirmPassword,setConfirmPassword]=useState('');
  const[show,setShow]=useState(false);
  const[error,setError]=useState('');
  const[busy,setBusy]=useState(false);
  const submit=async()=>{
    const cleanUsername=username.trim();
    if(!cleanUsername){setError('Hãy nhập tên đăng nhập Admin.');return;}
    if(password.length<PASSWORD_MIN_LENGTH){setError('Mật khẩu phải có ít nhất '+PASSWORD_MIN_LENGTH+' ký tự.');return;}
    if(password!==confirmPassword){setError('Mật khẩu xác nhận không khớp.');return;}
    setBusy(true);setError('');
    try{await onSetup({username:cleanUsername,password});}
    catch(e){setError(e.message||'Không thể tạo tài khoản Admin.');}
    finally{setBusy(false);}
  };
  return h('div',{className:'login-bg'},
    h('div',{className:'login-card'},
      h('div',{style:{display:'flex',flexDirection:'column',alignItems:'center',marginBottom:'1.25rem'}},
        h('img',{src:LOGO_SRC,style:{width:72,height:72,marginBottom:10}}),
        h('h1',{style:{fontSize:20,fontWeight:700,color:'var(--pri3)',textAlign:'center'}},'Thiết lập Admin lần đầu'),
        h('p',{style:{fontSize:12,color:'var(--tx2)',textAlign:'center',marginTop:6}},'Hệ thống chưa có mật khẩu Admin. Hãy tự tạo thông tin đăng nhập ban đầu.')
      ),
      error&&h('div',{style:{background:'#FCEBEB',color:'#A32D2D',padding:'8px 12px',borderRadius:6,fontSize:13,marginBottom:'1rem',textAlign:'center'}},error),
      h(F,{label:'Tên đăng nhập Admin'},h('input',{value:username,onChange:e=>{setUsername(e.target.value);setError('');},autoComplete:'username'})),
      h(F,{label:'Mật khẩu Admin'},
        h('div',{className:'pw-wrap'},
          h('input',{type:show?'text':'password',value:password,onChange:e=>{setPassword(e.target.value);setError('');},autoComplete:'new-password'}),
          h('button',{type:'button',className:'pw-eye',onClick:()=>setShow(v=>!v),title:show?'Ẩn mật khẩu':'Hiện mật khẩu'},h('i',{className:'ti ti-eye'+(show?'-off':''),style:{fontSize:15}}))
        )
      ),
      h(F,{label:'Xác nhận mật khẩu'},h('input',{type:show?'text':'password',value:confirmPassword,onChange:e=>{setConfirmPassword(e.target.value);setError('');},autoComplete:'new-password',onKeyDown:e=>e.key==='Enter'&&submit()})),
      h('button',{className:'bp',onClick:submit,disabled:busy,style:{width:'100%',padding:'10px',fontSize:14,justifyContent:'center',marginTop:4}},h('i',{className:'ti '+(busy?'ti-loader-2 spin':'ti-shield-check'),style:{fontSize:16}}),busy?'Đang tạo...':'Tạo tài khoản Admin')
    )
  );
}

/* ─── LOGIN ─── */
function LoginPage({employees,onLogin}){
  const isFaceMask=window.SCF_APP_VARIANT==='face-mask';
  const[un,su]=useState('');const[pw,sp]=useState('');const[show,ss]=useState(false);const[err,se]=useState('');const[busy,setBusy]=useState(false);
  const[resetOpen,setResetOpen]=useState(false);
  const submit=async()=>{
    if(busy)return;
    setBusy(true);se('');
    try{
      if(SCF_SERVER_AUTH_ENABLED){
        let user;
        try{user=await serverUsernameLogin(un,pw);}
        catch(e){
          if(e?.code!=='SESSION_ACTIVE')throw e;
          const agreed=await window.scfConfirm('Tài khoản này đang đăng nhập trên '+e.activeDeviceLabel+'. Bạn có muốn đăng xuất máy cũ để đăng nhập trên máy này không?','Tài khoản đã có máy đăng nhập');
          if(!agreed){se('Đã giữ nguyên phiên đăng nhập trên máy cũ.');return;}
          user=await serverUsernameLogin(un,pw,true);
        }
        if(isFaceMask&&!['admin','administrator'].includes(String(user?.role||'').toLowerCase())){
          await serverLogout();
          throw new Error('FACE MASK chỉ cho phép tài khoản Admin đăng nhập.');
        }
        onLogin(user);
        return;
      }
      const u=employees.find(e=>e.username===un);
      if(u&&await verifyPassword(pw,u.password)){
        if(isFaceMask&&!['admin','administrator'].includes(String(u.role||'').toLowerCase()))throw new Error('FACE MASK chỉ cho phép tài khoản Admin đăng nhập.');
        onLogin(u);
      }
      else se('Tên đăng nhập hoặc mật khẩu không đúng!');
    }catch(e){se(e.message||'Không thể kiểm tra mật khẩu.');}
    finally{setBusy(false);}
  };
  return h('div',{className:'login-bg'},
    h('div',{className:'login-card'},
      h('div',{style:{display:'flex',flexDirection:'column',alignItems:'center',marginBottom:'1.5rem'}},
        isFaceMask?h('div',{className:'face-mask-login-icon'},h('i',{className:'ti ti-mask'})):h('img',{src:LOGO_SRC,style:{width:78,height:78,marginBottom:10}}),
        h('h1',{style:{fontSize:22,fontWeight:700,color:'var(--pri3)'}},isFaceMask?'FACE MASK':'Thực Phẩm Sông Công')
      ),
      err&&h('div',{style:{background:'#FCEBEB',color:'#A32D2D',padding:'8px 12px',borderRadius:6,fontSize:13,marginBottom:'1rem',textAlign:'center'}},err),
      err&&window.scfDownloadAuthDiagnostics&&h('button',{type:'button',className:'btn',onClick:()=>window.scfDownloadAuthDiagnostics()},'Tải thông tin kiểm tra đăng nhập'),
      h(F,{label:'Tên đăng nhập hoặc email'},h('input',{value:un,onChange:e=>{su(e.target.value);se('');},onKeyDown:e=>e.key==='Enter'&&submit(),autoComplete:'username'})),
      h(F,{label:'Mật khẩu'},
        h('div',{className:'pw-wrap'},
          h('input',{type:show?'text':'password',value:pw,onChange:e=>{sp(e.target.value);se('');},onKeyDown:e=>e.key==='Enter'&&submit()}),
          h('button',{className:'pw-eye',onClick:()=>ss(s=>!s)},h('i',{className:'ti ti-eye'+(show?'-off':''),style:{fontSize:15}}))
        )
      ),
      h('button',{className:'bp',onClick:submit,disabled:busy,style:{width:'100%',padding:'10px',fontSize:15,justifyContent:'center',marginTop:4}},h('i',{className:'ti '+(busy?'ti-loader-2 spin':'ti-login'),style:{fontSize:16}}),busy?'Đang kiểm tra...':'Đăng nhập'),
      h('button',{type:'button',className:'bb',onClick:()=>setResetOpen(true),style:{width:'100%',justifyContent:'center',marginTop:'1rem',border:0,background:'transparent',color:'var(--pri)'}},
        h('i',{className:'ti ti-key'}),'Quên mật khẩu'
      )
    ),
    resetOpen&&h(AdminPasswordReset,{initialUsername:un,onClose:()=>setResetOpen(false)})
  );
}

function AdminPasswordReset({initialUsername,onClose}){
  const[step,setStep]=useState(1);
  const[username,setUsername]=useState(initialUsername||'');
  const[code,setCode]=useState('');
  const[password,setPassword]=useState('');
  const[confirm,setConfirm]=useState('');
  const[busy,setBusy]=useState(false);
  const[message,setMessage]=useState('');
  const[error,setError]=useState('');
  const sendCode=async()=>{
    if(!username.trim()){setError('Hãy nhập tên đăng nhập.');return;}
    setBusy(true);setError('');
    try{
      await requestAdminPasswordReset(username);
      setStep(2);
      setMessage('Nếu thông tin hợp lệ, mã 6 số đã được gửi tới email khôi phục. Mã có hiệu lực 10 phút.');
    }catch(e){setError(e.message||'Không thể gửi mã khôi phục.');}
    finally{setBusy(false);}
  };
  const resetPassword=async()=>{
    if(!/^\d{6}$/.test(code)){setError('Mã xác nhận phải gồm 6 chữ số.');return;}
    if(password.length<PASSWORD_MIN_LENGTH){setError('Mật khẩu mới phải có ít nhất '+PASSWORD_MIN_LENGTH+' ký tự.');return;}
    if(password!==confirm){setError('Mật khẩu xác nhận chưa khớp.');return;}
    setBusy(true);setError('');
    try{
      await confirmAdminPasswordReset(username,code,password);
      setMessage('Đã đổi mật khẩu. App sẽ tải lại để đăng nhập bằng mật khẩu mới.');
      setTimeout(()=>location.reload(),1200);
    }catch(e){setError(e.message||'Không thể đặt lại mật khẩu.');}
    finally{setBusy(false);}
  };
  return h(Modal,{title:'Khôi phục mật khẩu',onClose,big:false},
    h('div',{style:{maxWidth:520}},
      h('div',{style:{padding:'10px 12px',borderRadius:8,background:'#eef7f2',marginBottom:14,fontSize:13}},
        h('b',null,'Bảo mật: '),'Mã chỉ gửi tới email khôi phục đã lưu, hết hạn sau 10 phút và chỉ dùng được một lần.'
      ),
      error&&h('div',{style:{background:'#fce8e8',color:'#a32d2d',padding:'9px 12px',borderRadius:7,marginBottom:12}},error),
      message&&h('div',{style:{background:'#e8f3ff',color:'#175a91',padding:'9px 12px',borderRadius:7,marginBottom:12}},message),
      h(F,{label:'Tên đăng nhập *'},
        h('input',{value:username,disabled:step===2,onChange:e=>{setUsername(e.target.value);setError('');},autoComplete:'username'})
      ),
      step===2&&h(Fragment,null,
        h(F,{label:'Mã xác nhận 6 số *'},h('input',{value:code,inputMode:'numeric',maxLength:6,onChange:e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6)),autoComplete:'one-time-code'})),
        h(F,{label:'Mật khẩu mới *'},h('input',{type:'password',value:password,onChange:e=>setPassword(e.target.value),autoComplete:'new-password'})),
        h(F,{label:'Nhập lại mật khẩu mới *'},h('input',{type:'password',value:confirm,onChange:e=>setConfirm(e.target.value),autoComplete:'new-password'}))
      ),
      h('div',{className:'modal-actions'},
        h('button',{className:'bb',onClick:onClose,disabled:busy},'Hủy'),
        step===2&&h('button',{className:'bb',onClick:()=>{setStep(1);setCode('');setError('');setMessage('');},disabled:busy},'Gửi lại mã'),
        h('button',{className:'bp',onClick:step===1?sendCode:resetPassword,disabled:busy},
          h('i',{className:'ti '+(busy?'ti-loader-2 spin':step===1?'ti-mail-forward':'ti-lock-check')}),
          busy?'Đang xử lý...':step===1?'Gửi mã xác nhận':'Đặt mật khẩu mới'
        )
      )
    )
  );
}

const FACE_AI_MODEL_URL='https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights';
let faceAiModelsPromise=null;
function ensureFaceAiModels(){
  if(faceAiModelsPromise)return faceAiModelsPromise;
  faceAiModelsPromise=(async()=>{
    if(!window.faceapi)await window.scfLoadExternalScript('faceapi');
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(FACE_AI_MODEL_URL),
      faceapi.nets.faceLandmark68TinyNet.loadFromUri(FACE_AI_MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(FACE_AI_MODEL_URL)
    ]);
    return true;
  })().catch(error=>{faceAiModelsPromise=null;throw error;});
  return faceAiModelsPromise;
}
// V919: kiosk dùng ảnh vào 320. V958: quay lại 416 + camera 1280×720 để bắt mặt xa / thiếu sáng tốt hơn (chậm hơn chút).
const SCF_KIOSK_INPUT_SIZE=416;
let scfFaceAiWarm=null;
// Chạy thử 1 lần ngay sau khi tải mô hình để lần quét đầu tiên không bị chậm.
function scfWarmUpFaceAi(){
  if(scfFaceAiWarm)return scfFaceAiWarm;
  scfFaceAiWarm=(async()=>{try{const canvas=document.createElement('canvas');canvas.width=160;canvas.height=120;await faceapi.detectAllFaces(canvas,new faceapi.TinyFaceDetectorOptions({inputSize:SCF_KIOSK_INPUT_SIZE,scoreThreshold:0.65})).withFaceLandmarks(true).withFaceDescriptors();}catch{}return true;})();
  return scfFaceAiWarm;
}
function videoFrameCanvas(video,maxEdge=720){
  const width=video.videoWidth||0,height=video.videoHeight||0;
  const scale=Math.min(1,maxEdge/Math.max(width,height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(width*scale));
  canvas.height=Math.max(1,Math.round(height*scale));
  canvas.getContext('2d').drawImage(video,0,0,width,height,0,0,canvas.width,canvas.height);
  return canvas;
}
function legacyFaceHash(canvas){
  const small=document.createElement('canvas');small.width=8;small.height=8;
  const ctx=small.getContext('2d');ctx.drawImage(canvas,0,0,8,8);
  const data=ctx.getImageData(0,0,8,8).data;const hash=[];
  for(let i=0;i<data.length;i+=4)hash.push(Math.round((data[i]+data[i+1]+data[i+2])/3));
  return hash;
}
// V920: đo chất lượng ảnh đăng ký (độ sáng vùng mặt, ngược sáng, nhìn thẳng) và báo lý do cụ thể.
function scfFaceQualityIssue(quality,{maxYaw=0.3,minConfidence=80}={}){
  if(!quality)return'';
  const{brightness,frameBrightness,yaw,confidence}=quality;
  if(Number.isFinite(confidence)&&confidence<minConfidence)return'Ảnh chưa đủ rõ (AI tin cậy '+confidence+'%). Lau camera, đứng nơi đủ sáng rồi chụp lại.';
  if(Number.isFinite(brightness)&&brightness<70)return'Ảnh quá tối. Bật đèn hoặc đứng gần nguồn sáng, đèn chiếu vào mặt.';
  if(Number.isFinite(brightness)&&brightness>215)return'Ảnh quá chói. Tránh đèn rọi thẳng hoặc nắng chiếu vào mặt.';
  if(Number.isFinite(brightness)&&Number.isFinite(frameBrightness)&&frameBrightness-brightness>45)return'Đang bị ngược sáng (phía sau sáng hơn mặt). Quay lưng lại cửa sổ/đèn, để ánh sáng chiếu vào mặt.';
  if(Number.isFinite(yaw)&&Math.abs(yaw)>maxYaw)return maxYaw<0.4?'Hãy nhìn thẳng vào camera (mặt đang quay sang '+(yaw>0?'một bên':'bên kia')+').':'Mặt đang quay quá nhiều. Chỉ hơi nghiêng mặt khi chụp mẫu phụ.';
  return'';
}
function scfFaceQualityMetrics(canvas,face){
  const result={confidence:Math.round((face?.detection?.score||0)*100)};
  try{
    const ctx=canvas.getContext&&canvas.getContext('2d');
    if(ctx){
      const mean=(x,y,w,h)=>{const data=ctx.getImageData(Math.max(0,Math.floor(x)),Math.max(0,Math.floor(y)),Math.max(1,Math.floor(w)),Math.max(1,Math.floor(h))).data;let sum=0,count=0;for(let i=0;i<data.length;i+=16){sum+=(data[i]*299+data[i+1]*587+data[i+2]*114)/1000;count++;}return count?sum/count:NaN;};
      const box=face.detection.box;
      result.brightness=Math.round(mean(box.x+box.width*.2,box.y+box.height*.25,box.width*.6,box.height*.55));
      result.frameBrightness=Math.round(mean(0,0,canvas.width,canvas.height));
    }
  }catch{}
  try{
    const center=points=>({x:points.reduce((s,p)=>s+p.x,0)/points.length,y:points.reduce((s,p)=>s+p.y,0)/points.length});
    const left=center(face.landmarks.getLeftEye()),right=center(face.landmarks.getRightEye()),nose=face.landmarks.getNose()[3];
    const eyeGap=Math.hypot(right.x-left.x,right.y-left.y);
    if(eyeGap>0&&nose)result.yaw=Math.round(((nose.x-(left.x+right.x)/2)/eyeGap)*100)/100;
  }catch{}
  return result;
}
async function analyzeFaceWithAi(canvas){
  await ensureFaceAiModels();
  const options=new faceapi.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:0.55});
  const faces=await faceapi.detectAllFaces(canvas,options).withFaceLandmarks(true).withFaceDescriptors();
  if(!faces.length)throw new Error('AI chưa tìm thấy khuôn mặt. Hãy nhìn thẳng, đủ sáng và đưa mặt gần camera hơn.');
  if(faces.length>1)throw new Error('Ảnh có nhiều hơn một khuôn mặt. Chỉ để một người trước camera.');
  const face=faces[0];
  const box=face.detection.box;
  if(box.width<canvas.width*.18||box.height<canvas.height*.18)throw new Error('Khuôn mặt đang quá nhỏ. Hãy đưa mặt gần camera hơn.');
  return {descriptor:[...face.descriptor],confidence:Math.round((face.detection.score||0)*100),box:{x:box.x,y:box.y,width:box.width,height:box.height},quality:scfFaceQualityMetrics(canvas,face)};
}

// V958: camera nét hơn (ưu tiên 1280×720) cho chấm công.
const SCF_ATTENDANCE_CAMERA={facingMode:'user',width:{ideal:1280},height:{ideal:720}};
// V958: chấm công tự nhận diện — cần 3 khung hình liên tiếp đều khớp mẫu (khoảng cách ≤ 0,5, chặt hơn mức 0,58 khi chụp tay),
// rồi lấy trung bình 3 vector khuôn mặt để so khớp.
const SCF_AUTO_FACE_DISTANCE=0.5,SCF_AUTO_FACE_FRAMES=3;
function scfAverageDescriptor(list){
  return Array.from({length:128},(_,index)=>list.reduce((sum,item)=>sum+Number(item[index]||0),0)/Math.max(1,list.length));
}
// V958: in tên nhân viên + giờ chấm lên ảnh chấm công (dải tối phía dưới ảnh).
function scfAttendanceStampLines({name,empId,type,date,time,zone}){
  const day=/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))?String(date).split('-').reverse().join('/'):String(date||'');
  return [String(name||'').toUpperCase()+(empId?' · '+empId:''),(type==='out'?'RA CA':'VÀO CA')+' '+String(time||'').slice(0,5)+' · '+day+(zone?' · '+zone:'')];
}
async function scfStampAttendancePhoto(dataUrl,info={}){
  try{
    // Không vẽ được ảnh trong 1,5 giây thì lưu ảnh gốc, không để chấm công bị treo.
    const img=await new Promise((resolve,reject)=>{const image=new Image();const timer=setTimeout(()=>reject(new Error('timeout')),1500);image.onload=()=>{clearTimeout(timer);resolve(image);};image.onerror=error=>{clearTimeout(timer);reject(error);};image.src=dataUrl;});
    if(!img.width||!img.height)return dataUrl;
    const scale=Math.min(1,720/Math.max(img.width||1,img.height||1));
    const width=Math.max(1,Math.round(img.width*scale)),height=Math.max(1,Math.round(img.height*scale));
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,width,height);
    const [line1,line2]=scfAttendanceStampLines(info),size=Math.max(14,Math.round(width*0.045)),pad=Math.round(size*0.55),band=size*2+pad*3;
    ctx.fillStyle='rgba(0,0,0,0.58)';ctx.fillRect(0,height-band,width,band);
    ctx.fillStyle='#ffffff';ctx.textBaseline='top';
    ctx.font='700 '+size+'px Arial, sans-serif';ctx.fillText(line1,pad,height-band+pad,width-pad*2);
    ctx.fillStyle='#c9f2db';ctx.font='700 '+Math.round(size*0.88)+'px Arial, sans-serif';ctx.fillText(line2,pad,height-band+pad*2+size,width-pad*2);
    return canvas.toDataURL('image/jpeg',0.85);
  }catch{return dataUrl;}
}
// V971: đồng hồ giờ + ngày ở chân khung camera chấm công (theo giờ máy chủ nếu đã đo được độ lệch).
const SCF_ATT_WEEKDAYS=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
function scfAttendanceClockParts(ms){
  const d=new Date(ms),p=n=>String(n).padStart(2,'0');
  return {time:p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds()),date:SCF_ATT_WEEKDAYS[d.getDay()]+', '+p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()};
}
function AttendanceCameraClock(){
  const now=()=>typeof scfServerNow==='function'?scfServerNow():Date.now();
  const[ms,setMs]=useState(now);
  useEffect(()=>{const timer=setInterval(()=>setMs(now()),1000);return()=>clearInterval(timer);},[]);
  const parts=scfAttendanceClockParts(ms);
  return h('div',{className:'att-camera-clock','aria-live':'off'},h('b',null,parts.time),h('span',null,parts.date));
}
function CameraBox({onCapture,preview,setPreview,template,setTemplate,autoOpenSignal,simple=false,personName=''}) {
  const videoRef=useRef(null);const streamRef=useRef(null);
  const[started,setStarted]=useState(false);const[msg,setMsg]=useState('');const[processing,setProcessing]=useState(false);
  const bindStream=()=>{
    const v=videoRef.current;const st=streamRef.current;
    if(!v||!st)return;
    if(v.srcObject!==st)v.srcObject=st;
    const playPromise=v.play&&v.play();
    if(playPromise&&playPromise.catch)playPromise.catch(()=>{});
  };
  const stop=()=>{
    const v=videoRef.current;
    if(v){
      try{v.pause&&v.pause();}catch{}
      try{v.srcObject=null;}catch{}
    }
    if(streamRef.current){streamRef.current.getTracks().forEach(t=>t.stop());streamRef.current=null;}
    setStarted(false);
  };
  useEffect(()=>()=>stop(),[]);
  useEffect(()=>{if(started)bindStream();},[started]);
  const start=async()=>{
    if(!navigator.mediaDevices?.getUserMedia){
      const warn=!window.isSecureContext
        ? 'Camera có thể bị chặn khi app đang mở ở dạng file cục bộ. Hãy thử mở qua HTTPS/GitHub Pages hoặc kiểm tra lại quyền camera.'
        : 'Thiết bị hoặc trình duyệt này chưa hỗ trợ mở camera.';
      setMsg(warn);
      window.showToast(warn,'warn');
      return;
    }
    try{
      stop();
      const st=await navigator.mediaDevices.getUserMedia({video:SCF_ATTENDANCE_CAMERA,audio:false}).catch(()=>navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false}));
      streamRef.current=st;
      setPreview('');
      setStarted(true);
      setMsg('Camera đã sẵn sàng. Nhìn thẳng và giữ khuôn mặt đủ sáng.');
      void ensureFaceAiModels().then(()=>setMsg(simple?'Đưa mặt vào khung hình — máy tự nhận diện, không cần bấm chụp.':'AI khuôn mặt đã sẵn sàng. Nhìn thẳng vào camera.')).catch(e=>setMsg(e.message||'Chưa tải được AI khuôn mặt.'));
    }catch(e){
      const warn='Không mở được camera. Hãy cấp quyền camera cho trình duyệt rồi thử lại.';
      setMsg(warn);
      window.showToast(warn,'error');
    }
  };
  useEffect(()=>{if(autoOpenSignal)void start();},[autoOpenSignal]);
  const[matchedName,setMatchedName]=useState('');
  // V958: chế độ chấm công (simple) tự quét khuôn mặt, không cần bấm chụp.
  useEffect(()=>{
    if(!started||!simple||processing)return;
    let cancelled=false,timer,frames=[],firstMismatch=0;
    const saved=scfFaceDescriptorsOf(template);
    const reset=text=>{frames=[];setMatchedName('');if(text)setMsg(text);};
    const loop=async()=>{
      let next=350;
      try{
        await ensureFaceAiModels();
        const v=videoRef.current;
        if(cancelled||!v||!v.videoWidth||document.visibilityState!=='visible')return;
        const canvas=videoFrameCanvas(v,960);
        const faces=await faceapi.detectAllFaces(canvas,new faceapi.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:0.6})).withFaceLandmarks(true).withFaceDescriptors();
        if(cancelled)return;
        if(faces.length!==1){reset(faces.length>1?'Chỉ để một người trước camera.':'Đưa mặt vào khung hình, nhìn thẳng.');return;}
        const face=faces[0],box=face.detection.box;
        if(face.detection.score<0.75||box.width<canvas.width*.2||box.height<canvas.height*.2){reset('Đưa mặt gần camera hơn, nhìn thẳng, đủ sáng.');return;}
        const descriptor=[...face.descriptor];
        if(saved.length){
          const distance=scfFaceMinDistance(descriptor,saved.length?template:null);
          if(distance>SCF_AUTO_FACE_DISTANCE){
            firstMismatch=firstMismatch||Date.now();
            reset(Date.now()-firstMismatch>4000?'Chưa khớp mẫu mặt'+(personName?' của '+personName:'')+' (giống '+Math.max(0,Math.round(100-distance*60))+'%). Nhìn thẳng, đủ sáng, bỏ kính râm/khẩu trang; hoặc bấm Chụp tay.':'Đang nhận diện…');
            return;
          }
          firstMismatch=0;
        }
        frames.push({descriptor,canvas,face});next=150;
        if(saved.length)setMatchedName(personName||'Đã khớp');
        if(frames.length<SCF_AUTO_FACE_FRAMES){setMsg((personName?'Đã thấy '+personName+'. ':'Đã thấy khuôn mặt. ')+'Giữ yên…');return;}
        cancelled=true;
        const best=frames[frames.length-1];
        emitCapture(best.canvas,{descriptor:scfAverageDescriptor(frames.map(item=>item.descriptor)),confidence:Math.round((best.face.detection.score||0)*100),box:{x:best.face.detection.box.x,y:best.face.detection.box.y,width:best.face.detection.box.width,height:best.face.detection.box.height},quality:scfFaceQualityMetrics(best.canvas,best.face)},'auto');
      }catch(e){if(!cancelled)setMsg('Camera đang xử lý. '+(e?.message||''));}
      finally{if(!cancelled)timer=setTimeout(loop,next);}
    };
    timer=setTimeout(loop,400);
    return()=>{cancelled=true;clearTimeout(timer);};
  },[started,simple,processing,template,personName]);
  const emitCapture=(canvas,ai,mode)=>{
    const img=canvas.toDataURL('image/jpeg',.85);
    const fp=legacyFaceHash(canvas);
    setPreview(img);
    onCapture&&onCapture({image:img,faceHash:fp,faceDescriptor:ai.descriptor,faceDetectionScore:ai.confidence,faceBox:ai.box,faceModel:'face-api-128-v1',faceQuality:ai.quality,captureMode:mode});
    const qualityIssue=!simple?scfFaceQualityIssue(ai.quality,{maxYaw:0.6}):'';
    setMsg(qualityIssue?'Đã chụp nhưng: '+qualityIssue:mode==='auto'?'Đã nhận diện'+(personName?' '+personName:'')+' • đang xác nhận GPS và lưu chấm công…':'Đã chụp đúng 1 khuôn mặt • AI tin cậy '+ai.confidence+'%.');
    setMatchedName('');
    stop();
  };
  const snap=async()=>{
    const v=videoRef.current;
    if(processing)return;
    if(!v||!v.videoWidth||!v.videoHeight){setMsg('Camera chưa sẵn sàng.');return;}
    setProcessing(true);setMsg('AI đang dò và căn chỉnh khuôn mặt...');
    try{
      const canvas=videoFrameCanvas(v,960);
      const ai=await analyzeFaceWithAi(canvas);
      emitCapture(canvas,ai,'manual');
    }catch(e){
      const warn=e.message||'AI chưa xử lý được khuôn mặt. Hãy thử chụp lại.';
      setMsg(warn);window.showToast(warn,'warn',5000);
    }finally{setProcessing(false);}
  };
  const resetTemplate=()=>{setTemplate&&setTemplate(null);setPreview('');setMsg('Đã xóa mẫu mặt cũ. Hãy chụp lại khuôn mặt mới.');window.showToast('Đã xóa mẫu mặt cũ.','success');};
  return h('div',null,
    h('div',{className:'att-camera'},
      started&&simple&&h('div',{className:'att-camera-live'+(matchedName?' matched':'')},matchedName?h('span',null,h('i',{className:'ti ti-user-check'}),' '+matchedName):h('span',null,h('i',{className:'ti ti-scan'}),' Tự nhận diện')),
      started?h('video',{ref:videoRef,autoPlay:true,playsInline:true,muted:true})
      :preview?h('img',{src:preview})
      :h('div',{style:{textAlign:'center',padding:20}},h('i',{className:'ti ti-camera',style:{fontSize:42,display:'block',marginBottom:8}}),'Camera chấm công'),
      simple&&h(AttendanceCameraClock)
    ),
    msg&&h('div',{style:{fontSize:12,color:'#A32D2D',marginTop:8}},msg),
    h('div',{style:{display:'flex',gap:6,flexWrap:'wrap',marginTop:10}},
      h('button',{className:'bp',onClick:started?snap:start,disabled:processing},h('i',{className:'ti '+(processing?'ti-loader-2 spin':started?'ti-camera-check':'ti-camera'),style:{fontSize:15}}),processing?'Đang kiểm tra...':started?(simple?'Chụp tay':'Chụp khuôn mặt'):(simple?'Mở camera chấm công':'Mở camera')),
      started&&h('button',{onClick:stop,disabled:processing},h('i',{className:'ti ti-player-stop',style:{fontSize:14}}),'Tắt'),
      template&&!simple&&h('button',{onClick:resetTemplate,disabled:processing},h('i',{className:'ti ti-refresh',style:{fontSize:14}}),'Đăng ký lại')
    )
  );
}

// V919: trả cả lý do khi không nhận ra, để kiosk báo rõ (trùng mẫu / không khớp / chưa có mẫu).
const SCF_FACE_MATCH_DISTANCE=0.43,SCF_FACE_AMBIGUOUS_GAP=0.08;
function scfFaceDescriptorDistance(a,b){
  if(!a||!b||a.length<128||b.length<128)return Infinity;
  let squared=0;
  for(let index=0;index<128;index++){const delta=Number(a[index])-Number(b[index]);squared+=delta*delta;}
  return Math.sqrt(squared);
}
// V920: mẫu chính + mẫu phụ; khoảng cách = mẫu gần nhất.
function scfFaceDescriptorsOf(template){
  const list=[];
  if(template?.descriptor?.length>=128)list.push(template.descriptor);
  for(const sample of Array.isArray(template?.samples)?template.samples:[])if(sample?.descriptor?.length>=128)list.push(sample.descriptor);
  return list;
}
function scfFaceMinDistance(descriptor,template){
  let best=Infinity;for(const saved of scfFaceDescriptorsOf(template))best=Math.min(best,scfFaceDescriptorDistance(descriptor,saved));
  return best;
}
function kioskMatchFace(descriptor,employees){
  const templates=(employees||[]).filter(employee=>scfFaceDescriptorsOf(employee?.faceTemplate).length>0);
  if(!descriptor||descriptor.length<128)return{status:'none',templates:templates.length,candidates:[]};
  if(!templates.length)return{status:'empty',templates:0,candidates:[]};
  const candidates=templates.map(employee=>({employee,distance:scfFaceMinDistance(descriptor,employee.faceTemplate)})).sort((a,b)=>a.distance-b.distance);
  const best=candidates[0];
  if(best.distance>SCF_FACE_MATCH_DISTANCE)return{status:'unknown',templates:templates.length,best,candidates:[]};
  const close=candidates.filter(item=>item.distance-best.distance<SCF_FACE_AMBIGUOUS_GAP);
  if(close.length>1)return{status:'ambiguous',templates:templates.length,best,candidates:close};
  return{status:'match',templates:templates.length,best,candidates:[best]};
}
function kioskFindEmployee(descriptor,employees){
  const result=kioskMatchFace(descriptor,employees);
  return result.status==='match'?result.best:null;
}
function kioskNoMatchMessage(result){
  if(result?.status==='empty')return'Máy này chưa có mẫu khuôn mặt nào. Admin cần đăng ký khuôn mặt cho nhân viên.';
  if(result?.status==='ambiguous')return'Khuôn mặt giống mẫu đăng ký của nhiều nhân viên: '+result.candidates.slice(0,4).map(item=>(item.employee.name||item.employee.id)+' ('+item.employee.id+')').join(', ')+'. Admin hãy xóa mẫu đăng ký sai ở "Danh sách khuôn mặt nhân viên".';
  return'Không khớp với mẫu khuôn mặt nào trên máy này ('+(Number(result?.templates)||0)+' mẫu). Nếu đã đăng ký, hãy nhìn thẳng hoặc đăng ký lại mẫu mặt.';
}
// V919: tìm các mẫu khuôn mặt gần như trùng nhau giữa các nhân viên (kiosk sẽ không phân biệt được).
function scfFaceDuplicateMap(employees,limit=SCF_FACE_MATCH_DISTANCE){
  const list=(employees||[]).filter(employee=>scfFaceDescriptorsOf(employee?.faceTemplate).length>0),result=new Map();
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    let distance=Infinity;for(const descriptor of scfFaceDescriptorsOf(list[i].faceTemplate))distance=Math.min(distance,scfFaceMinDistance(descriptor,list[j].faceTemplate));
    if(distance>limit)continue;
    for(const[a,b]of[[list[i],list[j]],[list[j],list[i]]]){const key=String(a.id);if(!result.has(key))result.set(key,[]);result.get(key).push({employee:b,distance});}
  }
  return result;
}
function kioskEyeRatio(points){
  if(!points||points.length!==6)return 0;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const width=distance(points[0],points[3]);
  return width?(distance(points[1],points[5])+distance(points[2],points[4]))/(2*width):0;
}
function kioskPunchDecision(records,employeeId,now){
  const previous=(records||[]).filter(record=>record.empId===employeeId&&record.status==='valid').map(record=>({record,at:Date.parse(String(record.date||'')+'T'+String(record.time||'00:00'))})).filter(item=>Number.isFinite(item.at)&&item.at<=now).sort((a,b)=>b.at-a.at)[0];
  if(!previous||now-previous.at>18*3600000)return {type:'in',blocked:false,previous:null};
  if(now-previous.at<2*3600000)return {type:previous.record.type==='in'?'out':'in',blocked:true,previous:previous.record};
  return {type:previous.record.type==='in'?'out':'in',blocked:false,previous:previous.record};
}
// V921: tính đúng giờ theo chênh lệch có dấu so với giờ bắt đầu/kết thúc ca (−12h..+12h).
// Trước đây vào sớm vài phút (02:50 cho ca 03:00) bị gán ca trước và ghi "Đi muộn".
const SCF_SHIFT_LEAD_MINUTES=90;
function scfShiftMinutes(value){const p=String(value||'').split(':');return(Number(p[0])||0)*60+(Number(p[1])||0);}
function scfShiftOffsetMinutes(actual,reference){let d=((actual-reference)%1440+1440)%1440;if(d>720)d-=1440;return d;}
function scfShiftPunchStatus(type,time,shift){
  if(!shift)return'Đúng giờ';
  const actual=scfShiftMinutes(time);
  if(type==='in')return scfShiftOffsetMinutes(actual,scfShiftMinutes(shift.start))>0?'Đi muộn':'Đúng giờ';
  return scfShiftOffsetMinutes(actual,scfShiftMinutes(shift.end))<0?'Về sớm':'Đúng giờ';
}
// Vào ca: nếu sắp tới giờ bắt đầu một ca (trong 90 phút) thì gán ca đó; không thì ca đang diễn ra.
function scfShiftForPunch(workShifts,time,type){
  const list=Array.isArray(workShifts)?workShifts:[],m=scfShiftMinutes(time);
  if(type==='in'){
    const upcoming=list.map(sh=>({sh,lead:-scfShiftOffsetMinutes(m,scfShiftMinutes(sh.start))})).filter(x=>x.lead>0&&x.lead<=SCF_SHIFT_LEAD_MINUTES).sort((a,b)=>a.lead-b.lead)[0];
    if(upcoming)return upcoming.sh;
  }
  return list.find(sh=>{const start=scfShiftMinutes(sh.start),end=scfShiftMinutes(sh.end);return start<end?m>=start&&m<end:m>=start||m<end;})||list[0]||null;
}
// V923: 3 ca mặc định (dùng khi chưa có danh sách ca dùng chung trên máy chủ).
const SCF_DEFAULT_WORK_SHIFTS=[
    {id:'night',name:'Ca đêm',start:'22:00',end:'03:00',color:'#EDE7F6',textColor:'#4527A0'},
    {id:'morning',name:'Ca sáng',start:'03:00',end:'12:00',color:'#FFF8E1',textColor:'#E65100'},
    {id:'afternoon',name:'Ca chiều',start:'12:00',end:'22:00',color:'#FEF3C7',textColor:'#92400E'}
  ];
// V923: lịch ca. scf_work_schedules gồm {kind:'shifts'} (ca dùng chung), {kind:'default'} (ca + ngày nghỉ tuần), {kind:'day'} (sửa riêng ngày).
function scfSharedWorkShifts(schedules){
  const row=(Array.isArray(schedules)?schedules:[]).find(item=>item&&item.kind==='shifts');
  const list=Array.isArray(row?.shifts)?row.shifts.filter(sh=>sh&&sh.id&&/^\d{2}:\d{2}$/.test(String(sh.start||''))&&/^\d{2}:\d{2}$/.test(String(sh.end||''))):[];
  return list.length?list:null;
}
function scfUpsertSharedShifts(schedules,shifts,actor){
  const rows=Array.isArray(schedules)?schedules:[],record={id:'SHIFTS',kind:'shifts',shifts:shifts.map(sh=>({...sh})),updatedBy:actor||'',updatedAt:fmtDT()};
  return rows.some(item=>item.id==='SHIFTS')?rows.map(item=>item.id==='SHIFTS'?record:item):[...rows,record];
}
// Giá trị lịch của một người trong ngày: mã ca, 'off' (nghỉ) hoặc null (chưa xếp).
function scfScheduleFor(schedules,empId,date){
  const rows=Array.isArray(schedules)?schedules:[];
  const day=rows.find(item=>item&&item.kind==='day'&&String(item.empId)===String(empId)&&item.date===date&&item.shiftId);
  if(day)return{value:day.shiftId,source:'day'};
  const def=rows.find(item=>item&&item.kind==='default'&&String(item.empId)===String(empId)&&item.shiftId);
  if(!def)return null;
  const dow=new Date(String(date)+'T00:00:00Z').getUTCDay();
  return(def.offDays||[]).map(Number).includes(dow)?{value:'off',source:'default'}:{value:def.shiftId,source:'default'};
}
function scfScheduledShift(schedules,empId,date,workShifts){
  const sched=scfScheduleFor(schedules,empId,date);
  if(!sched)return{shift:null,off:false,scheduled:false};
  if(sched.value==='off')return{shift:null,off:true,scheduled:true};
  const shift=(workShifts||[]).find(sh=>sh.id===sched.value)||null;
  return{shift,off:false,scheduled:!!shift};
}
// V925: chốt bảng công tháng. scf_attendance_closings: mỗi người một bản ghi/tháng {id:'CL|YYYY-MM|empId',status:'closed'|'open',snapshot,response,...}.
// Tháng đã chốt của một người thì khóa sửa dữ liệu chấm công của người đó trong tháng (máy chủ cũng chặn).
const SCF_CLOSING_CONFIRM_DAYS=3;
function scfClosingId(month,empId){return'CL|'+month+'|'+empId;}
function scfClosingFor(closings,empId,month){return(Array.isArray(closings)?closings:[]).find(c=>c&&c.id===scfClosingId(month,empId))||null;}
function scfAttendanceLocked(closings,empId,date){const c=scfClosingFor(closings,empId,String(date||'').slice(0,7));return!!c&&c.status==='closed';}
function scfClosingMonthLabel(month){return'tháng '+String(month||'').slice(5,7)+'/'+String(month||'').slice(0,4);}
function scfAttendanceLockedMessage(date){return'Bảng công '+scfClosingMonthLabel(String(date||'').slice(0,7))+' đã chốt. Nếu thấy sai, hãy bấm "Báo sai" ở Báo cáo ngày công; người chốt sẽ mở chốt để sửa.';}
function scfClosingTime(iso){const d=new Date(iso);if(!Number.isFinite(d.getTime()))return'';const p=n=>String(n).padStart(2,'0');return p(d.getHours())+':'+p(d.getMinutes())+' '+p(d.getDate())+'/'+p(d.getMonth()+1);}
// none: chưa chốt · open: đang mở chốt để sửa · waiting: chờ nhân viên xác nhận · agreed · disputed · auto: quá hạn, tính là đồng ý.
function scfClosingState(c,nowMs=Date.now()){
  if(!c)return'none';
  if(c.status!=='closed')return'open';
  if(c.response?.status==='agreed')return'agreed';
  if(c.response?.status==='disputed')return'disputed';
  const deadline=Date.parse(c.deadline);
  return Number.isFinite(deadline)&&nowMs>deadline?'auto':'waiting';
}
function scfClosingStateLabel(c,nowMs=Date.now()){
  const state=scfClosingState(c,nowMs);
  return{none:'Chưa chốt',open:'Đang mở chốt để sửa',waiting:'Chờ xác nhận · hạn '+scfClosingTime(c?.deadline),agreed:'Đã đồng ý',disputed:'Báo sai',auto:'Tự đồng ý (quá hạn)'}[state];
}
// Số công tháng của một người (cùng cách tính với "Báo công theo tháng").
function scfMonthlyAttendanceSummary({records,requests,empId,month,workShifts}){
  const shifts=Array.isArray(workShifts)?workShifts:[],findShift=id=>shifts.find(sh=>sh.id===id);
  const rows=(Array.isArray(records)?records:[]).filter(r=>r&&String(r.empId)===String(empId)&&String(r.date||'').startsWith(month)&&r.status==='valid');
  const sorted=[...rows].sort((a,b)=>(String(a.date||'')+'T'+String(a.time||'')).localeCompare(String(b.date||'')+'T'+String(b.time||'')));
  let open=null,totalMinutes=0,overtimeMinutes=0;
  for(const record of sorted){
    if(record.type==='in'){open=record;continue;}
    if(record.type!=='out'||!open)continue;
    const start=Date.parse(String(open.date||'')+'T'+String(open.time||'00:00'));let end=Date.parse(String(record.date||'')+'T'+String(record.time||'00:00'));
    if(Number.isFinite(start)&&Number.isFinite(end)){
      if(end<=start)end+=86400000;
      const minutes=Math.round((end-start)/60000);
      if(minutes>0&&minutes<=24*60){
        totalMinutes+=minutes;
        const shift=findShift(open.workShiftId)||findShift(record.workShiftId);
        if(shift){let standard=scfShiftMinutes(shift.end)-scfShiftMinutes(shift.start);if(standard<=0)standard+=1440;overtimeMinutes+=Math.max(0,minutes-standard);}
      }
    }
    open=null;
  }
  const statusOf=r=>r.timeStatus||scfShiftPunchStatus(r.type,r.time,findShift(r.workShiftId));
  const monthRequests=(Array.isArray(requests)?requests:[]).filter(item=>item&&String(item.empId)===String(empId)&&String(item.date||'').startsWith(month));
  return{workDays:new Set(rows.map(r=>r.date).filter(Boolean)).size,inCount:rows.filter(r=>r.type==='in').length,outCount:rows.filter(r=>r.type==='out').length,
    hours:Math.round(totalMinutes/60*100)/100,overtime:Math.round(overtimeMinutes/60*100)/100,
    late:rows.filter(r=>r.type==='in'&&statusOf(r)==='Đi muộn').length,early:rows.filter(r=>r.type==='out'&&statusOf(r)==='Về sớm').length,
    requests:monthRequests.length,requestApproved:monthRequests.filter(item=>item.status==='approved').length};
}
function scfCloseEmployeeMonth(closings,{month,employee,summary,actor,nowIso}){
  const list=Array.isArray(closings)?closings:[],id=scfClosingId(month,employee.id),old=list.find(c=>c&&c.id===id)||null;
  const history=[...(Array.isArray(old?.history)?old.history:[])];
  if(old?.response&&old.status==='closed')history.push({action:old.response.status,by:String(old.empId),at:old.response.at||'',note:old.response.note||''});
  history.push({action:old?'reclose':'close',by:String(actor.id||''),byName:actor.name||'',at:nowIso});
  const record={id,kind:'employee',month,empId:String(employee.id),empName:employee.name||'',dept:employee.dept||'',status:'closed',round:(Number(old?.round)||0)+1,
    snapshot:{...summary},closedById:String(actor.id||''),closedByName:actor.name||'',closedAt:nowIso,
    deadline:new Date(Date.parse(nowIso)+SCF_CLOSING_CONFIRM_DAYS*86400000).toISOString(),response:null,history};
  return old?list.map(c=>c&&c.id===id?record:c):[...list,record];
}
function scfReopenEmployeeMonth(closings,{month,empId,actor,nowIso,reason}){
  const id=scfClosingId(month,empId);
  return(Array.isArray(closings)?closings:[]).map(c=>c&&c.id===id&&c.status==='closed'?{...c,status:'open',reopenedAt:nowIso,reopenedByName:actor.name||'',
    history:[...(Array.isArray(c.history)?c.history:[]),...(c.response?[{action:c.response.status,by:String(c.empId),at:c.response.at||'',note:c.response.note||''}]:[]),{action:'reopen',by:String(actor.id||''),byName:actor.name||'',at:nowIso,note:String(reason||'').trim()}]}:c);
}
function scfRespondClosing(closings,{id,empId,status,note,nowIso}){
  return(Array.isArray(closings)?closings:[]).map(c=>c&&c.id===id&&String(c.empId)===String(empId)&&c.status==='closed'&&!c.response
    ?{...c,response:{status,note:String(note||'').trim().slice(0,500),at:nowIso}}:c);
}
function AttendanceKiosk({employees,attendance,setAttendance,currentUser,attendanceZones,workShifts,workSchedules,onClose}){
  const videoRef=useRef(null),streamRef=useRef(null),positionRef=useRef(null),attendanceRef=useRef(attendance);
  const scanRef=useRef({employeeId:'',stable:0,closed:false,lastSavedId:'',lastSavedAt:0});
  const[active,setActive]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('Bấm Bắt đầu một lần để cấp quyền camera. Sau đó nhân viên không cần chạm máy.'),[lastResult,setLastResult]=useState(null);
  useEffect(()=>{attendanceRef.current=attendance;},[attendance]);
  const kioskTemplateCount=(employees||[]).filter(employee=>scfFaceDescriptorsOf(employee?.faceTemplate).length>0).length;
  const stop=()=>{streamRef.current?.getTracks().forEach(track=>track.stop());streamRef.current=null;if(videoRef.current)videoRef.current.srcObject=null;setActive(false);};
  useEffect(()=>()=>stop(),[]);
  const start=async()=>{
    if(busy||active)return;
    setBusy(true);setMessage('Đang mở camera và tải mô hình nhận diện...');
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('Thiết bị hoặc trang này chưa cho phép camera HTTPS.');
      await ensureFaceAiModels();
      await scfWarmUpFaceAi();
      const stream=await navigator.mediaDevices.getUserMedia({video:SCF_ATTENDANCE_CAMERA,audio:false}).catch(()=>navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false}));
      streamRef.current=stream;setActive(true);setMessage('Đưa một khuôn mặt vào khung hình, nhắm mắt khoảng 1 giây rồi mở.');
    }catch(error){setMessage(error.message||'Không mở được camera. Kiểm tra quyền camera rồi thử lại.');stop();}
    finally{setBusy(false);}
  };
  useEffect(()=>{
    if(active&&videoRef.current&&streamRef.current){videoRef.current.srcObject=streamRef.current;videoRef.current.play?.().catch(()=>{});}
  },[active]);
  useEffect(()=>{
    if(!active)return;
    if(!navigator.geolocation){setMessage('Thiết bị không hỗ trợ GPS; chưa thể tự ghi chấm công.');return;}
    const accept=position=>{positionRef.current={lat:position.coords.latitude,lon:position.coords.longitude,acc:position.coords.accuracy,at:Date.now()};};
    const fail=()=>{positionRef.current=null;};
    const options={enableHighAccuracy:true,maximumAge:30000,timeout:15000};
    const watchId=navigator.geolocation.watchPosition(accept,fail,options);
    const refresh=setInterval(()=>navigator.geolocation.getCurrentPosition(accept,fail,options),120000);
    return()=>{navigator.geolocation.clearWatch(watchId);clearInterval(refresh);};
  },[active]);
  useEffect(()=>{
    if(!active)return;
    let cancelled=false,timer,fast=false;
    const scan=async()=>{
      fast=false;
      try{
        if(streamRef.current?.getVideoTracks()[0]?.readyState==='ended'){stop();setMessage('Camera đã ngắt. Bấm Bắt đầu để mở lại.');return;}
        const video=videoRef.current;
        if(!video||!video.videoWidth||document.visibilityState!=='visible')return;
        const faces=await faceapi.detectAllFaces(video,new faceapi.TinyFaceDetectorOptions({inputSize:SCF_KIOSK_INPUT_SIZE,scoreThreshold:0.65})).withFaceLandmarks(true).withFaceDescriptors();
        if(cancelled)return;
        if(faces.length!==1){scanRef.current={...scanRef.current,employeeId:'',stable:0,closed:false};setMessage(faces.length>1?'Chỉ một người đứng trước camera.':'Đưa mặt vào khung hình.');return;}
        const face=faces[0],box=face.detection.box;
        if(face.detection.score<0.75||box.width<video.videoWidth*.2||box.height<video.videoHeight*.2){scanRef.current={...scanRef.current,employeeId:'',stable:0,closed:false};setMessage('Hãy đứng gần camera và nhìn thẳng, đủ sáng.');return;}
        const result=kioskMatchFace(face.descriptor,employees),matched=result.status==='match'?result.best:null;
        if(!matched){scanRef.current={...scanRef.current,employeeId:'',stable:0,closed:false};setMessage(kioskNoMatchMessage(result));return;}
        const state=scanRef.current;
        if(state.employeeId!==matched.employee.id){state.employeeId=matched.employee.id;state.stable=0;state.closed=false;}
        state.stable++;
        const eyes=[face.landmarks.getLeftEye(),face.landmarks.getRightEye()].map(kioskEyeRatio);
        const eyeRatio=(eyes[0]+eyes[1])/2;
        if(eyeRatio>0&&eyeRatio<.18)state.closed=true;
        if(state.stable<2||!state.closed||eyeRatio<.22){fast=true;setMessage('Đã thấy '+matched.employee.name+'. Nhắm mắt khoảng 1 giây rồi mở để xác nhận.');return;}
        state.closed=false;state.stable=0;
        const now=Date.now(),decision=kioskPunchDecision(attendanceRef.current,matched.employee.id,now);
        if(decision.blocked||state.lastSavedId===matched.employee.id&&now-state.lastSavedAt<120000){setMessage(matched.employee.name+' vừa chấm công; không ghi trùng.');return;}
        const pos=positionRef.current;
        if(!pos||now-pos.at>10*60000){setMessage('Chưa có GPS mới. Kiểm tra quyền vị trí trên điện thoại.');return;}
        const zone=employeeDepartmentIncludes(matched.employee,'Sản xuất')?attendanceZones.production:attendanceZones.office;
        const gps=gpsStatus(pos,zone);
        if(!gps.ok){setMessage('Thiết bị ở ngoài vùng chấm công '+zone.name+' ('+gps.distance+'m).');return;}
        const date=isoDate(),time=timeNow();
        const toMinutes=value=>{const parts=String(value||'').split(':');return (Number(parts[0])||0)*60+(Number(parts[1])||0);};
        const planned=scfScheduledShift(workSchedules,matched.employee.id,date,workShifts);
        const currentShift=decision.type==='in'&&planned.shift?planned.shift:scfShiftForPunch(workShifts,time,decision.type);
        const shift=decision.type==='out'&&decision.previous?(workShifts.find(item=>item.id===decision.previous.workShiftId)||currentShift):currentShift;
        const timeStatus=scfShiftPunchStatus(decision.type,time,shift);
        setMessage('Đang lưu ảnh chấm công của '+matched.employee.name+'…');
        const stored=await scfStoreAttendancePhoto(await scfStampAttendancePhoto(videoFrameCanvas(video,720).toDataURL('image/jpeg',.85),{name:matched.employee.name,empId:matched.employee.id,type:decision.type,date,time,zone:zone.name}));
        const record={id:'CC'+uid(),empId:matched.employee.id,empName:matched.employee.name,dept:matched.employee.dept||'',date,time,type:decision.type,workShiftId:shift?.id||'',workShiftName:shift?.name||'',workShiftStart:shift?.start||'',workShiftEnd:shift?.end||'',timeStatus,faceScore:Math.round(100-matched.distance*60),faceOk:true,lat:pos.lat,lon:pos.lon,accuracy:pos.acc,distance:gps.distance,gpsOk:true,attendanceZoneId:zone.id,attendanceZoneName:zone.name,photo:stored.photo,photoPath:stored.photoPath,status:'valid',note:'Kiosk tự nhận diện · nhắm/mở mắt'+(decision.type==='in'&&planned.off?' · làm ngày nghỉ theo lịch':''),createdBy:currentUser.name,createdAt:fmtDT(),source:'kiosk'};
        state.lastSavedId=matched.employee.id;state.lastSavedAt=now;
        attendanceRef.current=[record,...attendanceRef.current];
        setAttendance(previous=>previous.some(item=>item.id===record.id)?previous:[record,...previous]);
        setLastResult(record);setMessage((decision.type==='in'?'Vào ca':'Ra ca')+' thành công: '+matched.employee.name+' lúc '+shortTime(time));
      }catch(error){if(!cancelled)setMessage('Camera đang xử lý hoặc bị gián đoạn. '+(error.message||'Vui lòng thử lại.'));}
      // V919: đang chờ nhắm/mở mắt thì quét dày hơn để bắt kịp cái chớp mắt.
      finally{if(!cancelled)timer=setTimeout(scan,fast?120:450);}
    };
    timer=setTimeout(scan,300);
    return()=>{cancelled=true;clearTimeout(timer);};
  },[active,employees,attendanceZones,workShifts,workSchedules,setAttendance,currentUser.name]);
  return h('div',{className:'attendance-kiosk'},
    h('div',{className:'attendance-kiosk-head'},h('b',null,'SCFOOD · Chấm công tự động',h('small',{className:'attendance-kiosk-count'},' · '+kioskTemplateCount+' mẫu khuôn mặt')),h('button',{onClick:()=>{stop();onClose();}},'Thoát & đăng xuất')),
    h('div',{className:'attendance-kiosk-camera'},h('video',{ref:videoRef,autoPlay:true,playsInline:true,muted:true})),
    h('div',{className:'attendance-kiosk-message','aria-live':'polite'},message),
    lastResult&&h('div',{className:'attendance-kiosk-result'},h('b',null,lastResult.empName),h('span',null,(lastResult.type==='in'?'Vào ca':'Ra ca')+' · '+shortTime(lastResult.time))),
    !active?h('button',{className:'bp',onClick:start,disabled:busy},busy?'Đang chuẩn bị...':'Bắt đầu camera'):h('button',{onClick:stop},'Tạm dừng'),
    h('p',{className:'attendance-kiosk-hint'},'Đứng cách camera 40–60 cm, nhìn thẳng, đủ sáng, không ngược sáng, bỏ khẩu trang/kính râm. Bản thử nghiệm có người giám sát. Chỉ lưu khi một khuôn mặt khớp rõ, có thao tác nhắm/mở mắt và GPS hợp lệ. Nhận diện ảnh/video giả chưa thể bảo đảm tuyệt đối; luôn giữ cách chấm công dự phòng.')
  );
}
function scfNormalizeAttendanceZones(zones){
  const result={};
  for(const [id,name]of [['office','Vùng 1: KẾ TOÁN'],['production','Vùng 2: SẢN XUẤT']]){
    const zone=zones?.[id];
    const lat=Number(zone?.lat),lon=Number(zone?.lon),radius=Number(zone?.radius);
    if(!zone||zone.lat===''||zone.lon===''||zone.lat==null||zone.lon==null||!Number.isFinite(lat)||!Number.isFinite(lon)||!Number.isFinite(radius)||Math.abs(lat)>90||Math.abs(lon)>180||radius<=0)
      throw new Error('Kiểm tra lại tọa độ và bán kính của '+name+'.');
    result[id]={id,name,description:id==='production'?'Áp dụng cho các bộ phận Sản xuất':'Áp dụng cho Kế toán và Lái xe',lat,lon,radius};
  }
  return result;
}
function scfEmployeeAttendanceZone(employee,zones){
  return employeeDepartmentIncludes(employee,'Sản xuất')?zones.production:zones.office;
}
// V920: ảnh lúc chấm công lưu ở kho ảnh riêng (bảng chấm công chỉ giữ đường dẫn, không phình dữ liệu).
// Mất mạng/kho ảnh lỗi thì giữ ảnh nhỏ 240px trong bản ghi để vẫn kiểm tra được.
function scfDataUrlToFile(dataUrl,name){
  const[head,body]=String(dataUrl||'').split(',');const type=(head.match(/^data:([^;]+)/)||[])[1]||'image/jpeg';
  const binary=atob(body||'');const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  return new File([bytes],name||'cham-cong.jpg',{type});
}
async function scfStoreAttendancePhoto(dataUrl){
  const source=String(dataUrl||'');
  if(!/^data:image\//.test(source))return{photo:source,photoPath:''};
  try{
    if(typeof uploadPhoto!=='function'||typeof sb==='undefined'||!sb)throw new Error('Chưa kết nối kho ảnh.');
    const url=await uploadPhoto(scfDataUrlToFile(source,'cham-cong.jpg'),'attendance',{max:480,quality:.7,requireRemote:true});
    return{photo:url,photoPath:typeof storagePhotoPathFromUrl==='function'?storagePhotoPathFromUrl(url):''};
  }catch(error){
    console.warn('Ảnh chấm công:',error?.message||error);
    try{const small=await resizeImageFile(scfDataUrlToFile(source,'cham-cong.jpg'),240,.6);return{photo:small.dataUrl,photoPath:'',photoLocalOnly:true};}
    catch{return{photo:'',photoPath:''};}
  }
}
function scfBuildFaceTemplate(capture,employeeName){
  return capture?{hash:[...(capture.faceHash||[])],descriptor:[...(capture.faceDescriptor||[])],model:capture.faceModel||'',detectionScore:capture.faceDetectionScore||0,image:capture.image||'',box:capture.faceBox?{...capture.faceBox}:null,updatedAt:fmtDT(),updatedBy:employeeName}:null;
}
function AttendanceTab({section='punch',attendance,setAttendance,attendanceRequests,setAttendanceRequests,notify,workSchedules,setWorkSchedules,attendanceClosings,setAttendanceClosings,employees,setEmployees,replaceEmployees,currentUser,company,saveAttendanceZones,loadAttendanceZones,reportTitle='Báo cáo chấm công',onKioskExit,onKPI4P}) {
  const settingsKey='scf_att_settings';
  const defaultWorkShifts=SCF_DEFAULT_WORK_SHIFTS;
  const defaultAttendanceZones={
    office:{id:'office',name:'Vùng 1: KẾ TOÁN',description:'Áp dụng cho Kế toán và Lái xe',lat:W_LAT,lon:W_LON,radius:300},
    production:{id:'production',name:'Vùng 2: SẢN XUẤT',description:'Áp dụng cho các bộ phận Sản xuất',lat:W_LAT,lon:W_LON,radius:300}
  };
  const[settings,setSettings]=useLS(settingsKey,{lat:W_LAT,lon:W_LON,radius:300,start:'08:00',end:'17:00',workShifts:defaultWorkShifts,zones:defaultAttendanceZones});
  const[zoneDraftDirty,setZoneDraftDirty]=useState(false);
  const[zoneSaving,setZoneSaving]=useState(false);
  const[zoneSaveError,setZoneSaveError]=useState('');
  const localWorkShifts=Array.isArray(settings.workShifts)&&settings.workShifts.length===3?settings.workShifts:defaultWorkShifts;
  // V923: ca dùng chung trên máy chủ (mọi máy cùng giờ ca); chưa có thì dùng ca trên máy này như trước.
  const sharedWorkShifts=scfSharedWorkShifts(workSchedules);
  const workShifts=sharedWorkShifts||localWorkShifts;
  const[zaloWebhook,setZaloWebhook]=useLS('scf_zalo_webhook','');
  const[cap,setCap]=useState(null);const[preview,setPreview]=useState('');
  const[pos,setPos]=useState(null);const[gpsMsg,setGpsMsg]=useState('');
  const[gpsBusy,setGpsBusy]=useState(false);
  const[punchBusy,setPunchBusy]=useState(false);
  const[punchPending,setPunchPending]=useState(false);
  const[kioskOpen,setKioskOpen]=useState(()=>{try{return sessionStorage.getItem('scf_attendance_kiosk_active')==='1';}catch{return false;}});
  const[lastPunchShare,setLastPunchShare]=useState(null);
  const[faceViewer,setFaceViewer]=useState(null);
  const[punchViewer,setPunchViewer]=useState(null);
  const[faceSampleBusy,setFaceSampleBusy]=useState(false);
  const[faceDeleting,setFaceDeleting]=useState('');
  const faceDuplicates=section==='settings'&&typeof scfFaceDuplicateMap==='function'?scfFaceDuplicateMap(employees):new Map();
  const[cameraAutoOpenSignal,setCameraAutoOpenSignal]=useState(0);
  const[isCompactMobile,setIsCompactMobile]=useState(()=>window.innerWidth<=768);
  const[quickPunchMode,setQuickPunchMode]=useState(()=>window.innerWidth<=768);
  const[mobileInfoOpen,setMobileInfoOpen]=useState(false);
  const isAdmin=currentUser.role==='admin';
  const isManager=currentUser.role==='manager';
  const canManage=isAdmin||isManager;
  // V918: chỉ Admin được xóa ảnh khuôn mặt đăng ký (xóa trên máy chủ, cả hồ sơ Admin & Ban Giám Đốc).
  const canDeleteFace=['admin','administrator'].includes(String(currentUser.role||'').toLowerCase())&&!window.__SCF_ACCESS_CONTEXT?.readOnly&&typeof serverClearEmployeeFace==='function';
  const deleteFace=async employee=>{
    if(!canDeleteFace||!employee?.faceTemplate||faceDeleting)return;
    const ok=await window.scfConfirm('Xóa ảnh khuôn mặt đăng ký của '+(employee.name||employee.id)+'? Máy chấm công sẽ không nhận khuôn mặt này nữa; nhân viên phải đăng ký lại.','Xóa ảnh khuôn mặt',true,'Xóa ảnh');
    if(!ok)return;
    setFaceDeleting(String(employee.id));
    try{
      const updated=await serverClearEmployeeFace(employee.id);
      const apply=list=>(list||[]).map(item=>String(item.id)===String(employee.id)?{...item,...(updated||{}),faceTemplate:null}:item);
      if(typeof replaceEmployees==='function')replaceEmployees(apply);else setEmployees(apply);
      setFaceViewer(current=>current&&String(current.id)===String(employee.id)?null:current);
      if(String(emp?.id||'')===String(employee.id)){setPreview('');setCap(null);}
      window.showToast('Đã xóa ảnh khuôn mặt đăng ký của '+(employee.name||employee.id)+'.','success');
    }catch(error){window.showToast(error.message||'Chưa xóa được ảnh khuôn mặt.','error',10000);}
    finally{setFaceDeleting('');}
  };
  const normalizeDept=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
  const localAttendanceZones={
    office:{...defaultAttendanceZones.office,lat:settings.lat??W_LAT,lon:settings.lon??W_LON,radius:settings.radius??300,...(settings.zones?.office||{})},
    production:{...defaultAttendanceZones.production,...(settings.zones?.production||{})}
  };
  let sharedAttendanceZones=null;
  try{if(company?.attendanceZones?.zones)sharedAttendanceZones=scfNormalizeAttendanceZones(company.attendanceZones.zones);}catch{}
  const attendanceZones=section==='settings'&&isAdmin?localAttendanceZones:(sharedAttendanceZones||localAttendanceZones);
  const attendanceZoneForEmployee=employee=>scfEmployeeAttendanceZone(employee,attendanceZones);
  useEffect(()=>{
    if(section==='settings'&&isAdmin&&sharedAttendanceZones&&!zoneDraftDirty)setSettings(previous=>({...previous,zones:sharedAttendanceZones}));
  },[section,company?.attendanceZones?.updatedAt]);
  useEffect(()=>{
    if(settings.zones?.office&&settings.zones?.production)return;
    setSettings(prev=>({...prev,zones:{
      office:{...defaultAttendanceZones.office,lat:prev.lat??W_LAT,lon:prev.lon??W_LON,radius:prev.radius??300,...(prev.zones?.office||{})},
      production:{...defaultAttendanceZones.production,...(prev.zones?.production||{})}
    }}));
  },[]);
  const managerEmployees=employees.filter(e=>{
    const dept=normalizeDept(e.dept);
    return e.role!=='admin'&&e.role!=='driver'&&!dept.includes('ban giam doc')&&!dept.includes('giam doc')&&dept!=='lai xe';
  });
  const managerEmployeeIds=new Set(managerEmployees.map(e=>e.id));
  // V921: đơn giải trình / bổ sung công (file attendance-requests.js tải ngầm khi mở trang).
  const[,setRequestsReady]=useState(typeof ScfAttendanceRequestsPanel==='function');
  useEffect(()=>{
    if(typeof ScfAttendanceRequestsPanel==='function'||typeof setAttendanceRequests!=='function'||typeof scfLoadOptionalScript!=='function'||typeof SCF_ATTENDANCE_REQUESTS_SCRIPT==='undefined')return;
    let alive=true;scfLoadOptionalScript('ScfAttendanceRequestsPanel',SCF_ATTENDANCE_REQUESTS_SCRIPT,'Chưa tải được phần đơn giải trình.').then(()=>{if(alive)setRequestsReady(true);}).catch(error=>console.warn(error?.message||error));
    return()=>{alive=false;};
  },[]);
  // V923: lịch ca của tôi (7 ngày tới).
  const renderMySchedule=()=>{
    if(!Array.isArray(workSchedules))return null;
    const start=isoDate(),dates=Array.from({length:7},(_,i)=>new Date(Date.parse(start+'T00:00:00Z')+i*86400000).toISOString().slice(0,10));
    const items=dates.map(date=>({date,plan:scfScheduledShift(workSchedules,currentUser.id,date,workShifts)}));
    if(!items.some(item=>item.plan.scheduled))return null;
    const wd=['CN','T2','T3','T4','T5','T6','T7'];
    return h('div',{className:'card att-my-schedule'},h('div',{className:'att-request-title'},h('span',null,'Lịch ca của tôi · 7 ngày tới')),
      h('div',{className:'att-my-schedule-days'},items.map(item=>h('div',{key:item.date,className:'att-my-schedule-day'+(item.date===start?' today':'')},
        h('small',null,wd[new Date(item.date+'T00:00:00Z').getUTCDay()]+' '+item.date.slice(8,10)+'/'+item.date.slice(5,7)),
        h('b',{style:item.plan.shift?{background:item.plan.shift.color,color:item.plan.shift.textColor}:null},item.plan.off?'Nghỉ':item.plan.shift?item.plan.shift.name:'—'),
        item.plan.shift&&h('small',null,item.plan.shift.start+'–'+item.plan.shift.end)))));
  };
  // V924: mời bật nhắc chấm công trên điện thoại (người có lịch ca hoặc được xem Tình hình hôm nay).
  const renderReminderOptIn=()=>typeof ScfReminderOptIn==='function'&&h(ScfReminderOptIn,{currentUser,show:(Array.isArray(workSchedules)?workSchedules:[]).some(r=>r&&r.kind!=='shifts'&&String(r.empId)===String(currentUser.id))||(currentUser.permissions||[]).includes('attendance_today')});
  // V925: bảng công đã chốt của chính mình — Đồng ý / Báo sai trong 3 ngày (quá hạn tính là đồng ý).
  const renderMyClosing=()=>{
    if(typeof scfClosingState!=='function')return null;
    const mine=(Array.isArray(attendanceClosings)?attendanceClosings:[]).filter(c=>c&&String(c.empId)===String(currentUser.id));
    const waiting=mine.filter(c=>scfClosingState(c)==='waiting').sort((a,b)=>String(b.month).localeCompare(String(a.month)))[0];
    const lastMonth=(()=>{const d=new Date(isoDate().slice(0,7)+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);return d.toISOString().slice(0,7);})();
    const recent=mine.slice().sort((a,b)=>String(b.month).localeCompare(String(a.month)))[0];
    // Chờ xác nhận trước; sau đó tháng đang xem; không thì bảng công gần nhất (tháng trước) để thấy kết quả vừa xác nhận.
    const c=waiting||mine.find(x=>x.month===month)||(recent&&recent.month>=lastMonth?recent:null);
    if(!c)return null;
    const state=scfClosingState(c),s=c.snapshot||{},label=scfClosingMonthLabel(c.month),canRespond=state==='waiting'&&typeof setAttendanceClosings==='function'&&!window.__SCF_ACCESS_CONTEXT?.readOnly;
    const respond=status=>{
      const note=closingNote.trim();
      if(status==='disputed'&&!note){window.showToast('Ghi rõ chỗ sai (ngày nào, thiếu hoặc sai gì).','warn');return;}
      setAttendanceClosings(prev=>scfRespondClosing(prev,{id:c.id,empId:currentUser.id,status,note:status==='disputed'?note:'',nowIso:new Date().toISOString()}));
      if(status==='disputed')notify?.({recipientIds:[c.closedById].filter(Boolean),title:'Báo sai bảng công '+label,message:(c.empName||currentUser.name||'')+': '+note,icon:'ti-alert-triangle',type:'warning',sourceType:'attendance-closing',sourceId:c.id,targetPage:'attendance_closing'});
      setClosingDispute(false);setClosingNote('');
      window.showToast(status==='agreed'?'Đã xác nhận bảng công '+label+'.':'Đã gửi báo sai. Người chốt sẽ kiểm tra và chốt lại.','success');
    };
    return h('div',{className:'card att-closing-mine '+state},
      h('div',{className:'att-request-title'},h('span',null,h('i',{className:'ti ti-lock-check'}),' Bảng công '+label),h('span',{className:'att-closing-badge'},scfClosingStateLabel(c))),
      state==='open'?h('div',{className:'att-closing-note'},'Bảng công tháng này đang được mở để sửa. Bạn sẽ nhận thông báo khi chốt lại.'):
      h(React.Fragment,null,
        h('div',{className:'att-closing-figures'},[['Ngày công',s.workDays],['Tổng giờ',s.hours],['Tăng ca',s.overtime||0],['Đi muộn',s.late||0],['Về sớm',s.early||0],['Đơn giải trình',s.requests||0]].map(([k,v])=>h('div',{key:k},h('small',null,k),h('b',null,v??0)))),
        h('div',{className:'att-closing-note'},'Chốt lúc '+scfClosingTime(c.closedAt)+(c.closedByName?' bởi '+c.closedByName:'')+'.'+(state==='waiting'?' Hạn xác nhận: '+scfClosingTime(c.deadline)+'. Quá hạn được tính là đồng ý.':'')),
        state==='disputed'&&h('div',{className:'att-closing-note'},'Bạn đã báo sai: '+(c.response?.note||'')+'. Người chốt sẽ kiểm tra.'),
        canRespond&&(closingDispute
          ?h('div',{className:'att-closing-dispute'},h('textarea',{value:closingNote,maxLength:500,placeholder:'Sai ở đâu? Ví dụ: ngày 12/11 thiếu lượt ra ca 12:00',onChange:e=>setClosingNote(e.target.value)}),
            h('div',{className:'att-closing-actions'},h('button',{type:'button',onClick:()=>{setClosingDispute(false);setClosingNote('');}},'Hủy'),h('button',{type:'button',className:'btn-p',onClick:()=>respond('disputed')},'Gửi báo sai')))
          :h('div',{className:'att-closing-actions'},h('button',{type:'button',className:'btn-p',onClick:()=>respond('agreed')},h('i',{className:'ti ti-check'}),' Đồng ý'),h('button',{type:'button',onClick:()=>setClosingDispute(true)},h('i',{className:'ti ti-alert-triangle'}),' Báo sai')))));
  };
  const renderRequests=mode=>typeof ScfAttendanceRequestsPanel==='function'&&typeof setAttendanceRequests==='function'&&!window.__SCF_ACCESS_CONTEXT?.readOnly&&h(ScfAttendanceRequestsPanel,{mode,requests:attendanceRequests||[],setRequests:setAttendanceRequests,attendance,setAttendance,employees,currentUser,workShifts,timeStatus,managedIds:managerEmployeeIds,notify,closings:attendanceClosings});
  const selfEmpId=employees.some(e=>e.id===currentUser.id)?currentUser.id:'';
  const[empId,setEmpId]=useState(selfEmpId);
  const[q,setQ]=useState('');const[day,setDay]=useState(isoDate());
  const[periodMode,setPeriodMode]=useState('month');
  const[month,setMonth]=useState(isoDate().slice(0,7));
  const[closingNote,setClosingNote]=useState(''),[closingDispute,setClosingDispute]=useState(false);
  const selectedEmpId=isAdmin?(empId||selfEmpId):isManager?empId:selfEmpId;
  useEffect(()=>{
    if(isAdmin){
      if(!empId&&selfEmpId)setEmpId(selfEmpId);
      return;
    }
    if(isManager){
      if(empId&&!managerEmployeeIds.has(empId)){setEmpId('');setPreview('');setCap(null);}
      return;
    }
    if(empId!==selfEmpId){
      setEmpId(selfEmpId);
      setPreview('');
      setCap(null);
      setMobileInfoOpen(false);
    }
  },[isAdmin,isManager,empId,selfEmpId,employees]);
  useEffect(()=>{
    const onResize=()=>{
      const mobile=window.innerWidth<=768;
      setIsCompactMobile(mobile);
      if(!mobile){
        setQuickPunchMode(false);
        setMobileInfoOpen(false);
      }
    };
    window.addEventListener('resize',onResize);
    return ()=>window.removeEventListener('resize',onResize);
  },[]);
  const emp=employees.find(e=>e.id===selectedEmpId)||currentUser;
  const activeAttendanceZone=attendanceZoneForEmployee(emp);
  const scopedAttendance=canManage?attendance:attendance.filter(a=>a.empId===currentUser.id);
  const periodRecords=scopedAttendance.filter(a=>periodMode==='month'?String(a.date||'').startsWith(month):a.date===day);
  const myToday=scopedAttendance.filter(a=>a.date===isoDate()&&a.empId===selectedEmpId).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
  const selectedRecords=scopedAttendance.filter(a=>a.empId===selectedEmpId&&a.status==='valid').sort((a,b)=>(String(a.date||'')+'T'+String(a.time||'')).localeCompare(String(b.date||'')+'T'+String(b.time||'')));
  const lastCandidate=selectedRecords[selectedRecords.length-1];
  const lastCandidateMs=lastCandidate?Date.parse(String(lastCandidate.date||'')+'T'+String(lastCandidate.time||'00:00')):0;
  const lastAgeHours=lastCandidateMs?(Date.now()-lastCandidateMs)/3600000:999;
  const last=lastAgeHours>=0&&lastAgeHours<=18?lastCandidate:null;
  const nextType=!last||last.type==='out'?'in':'out';
  const needEmp=()=>canManage&&!empId;
  const gs=gpsStatus(pos,activeAttendanceZone);
  const tpl=emp.faceTemplate;
  const faceMatch=faceMatchResult(cap,tpl);
  const score=faceMatch.score;
  const faceOk=!!tpl&&!!cap&&faceMatch.ok;
  const faceState=!tpl?'Chưa có mẫu mặt':!cap?'Chưa chụp mặt':faceOk?'Mặt hợp lệ':'Mặt chưa khớp';
  const faceStateStyle=faceOk
    ? {background:'#EAF3DE',color:'#3B6D11'}
    : (!tpl||!cap)
      ? {background:'#F1EFE8',color:'#6B6B67'}
      : {background:'#FCEBEB',color:'#A32D2D'};
  const gpsState=!pos?'Chưa có GPS':gs.ok?'GPS hợp lệ':'GPS ngoài vùng';
  const gpsStateStyle=pos&&gs.ok
    ? {background:'#EAF3DE',color:'#3B6D11'}
    : !pos
      ? {background:'#F1EFE8',color:'#6B6B67'}
      : {background:'#FCEBEB',color:'#A32D2D'};
  const readyPunch=!needEmp()&&!!tpl&&!!cap&&faceOk&&!!pos&&gs.ok&&!punchBusy;
  const readyReasons=[
    needEmp()?'chưa chọn nhân viên':null,
    !tpl?'chưa có mẫu mặt':null,
    tpl&&!cap?'chưa chụp mặt':null,
    tpl&&cap&&!faceOk?'mặt chưa khớp':null,
    !pos?'chưa có GPS':null,
    pos&&!gs.ok?'GPS ngoài vùng':null
  ].filter(Boolean);
  const readyDetail=readyPunch?'Sẵn sàng lưu giờ vào ca.':'Thiếu: '+readyReasons.join(' • ');
  const readyLabel=readyPunch?'Đủ điều kiện vào ca':'Chưa đủ điều kiện';
  const readyStyle=readyPunch
    ? {background:'#0F6E56',color:'#fff',fontWeight:700,boxShadow:'0 0 0 1px rgba(15,110,86,.15) inset'}
    : {background:'#FAEEDA',color:'#854F0B',fontWeight:700};
  const showQuickPunch=isCompactMobile&&quickPunchMode;
  const timeToMin=t=>{const p=String(t||'').split(':').map(x=>parseInt(x,10)||0);return p[0]*60+p[1];};
  const shiftAtTime=t=>{
    const m=timeToMin(t);
    return workShifts.find(sh=>{
      const start=timeToMin(sh.start),end=timeToMin(sh.end);
      return start<end?(m>=start&&m<end):(m>=start||m<end);
    })||workShifts[0];
  };
  const plannedToday=scfScheduledShift(workSchedules,emp?.id,isoDate(),workShifts);
  const activeWorkShift=nextType==='out'&&last
    ?(workShifts.find(sh=>sh.id===last.workShiftId)||shiftAtTime(last.time))
    :(plannedToday.shift||scfShiftForPunch(workShifts,timeNow(),'in'));
  const updateWorkShift=(id,key,value)=>{
    const next=workShifts.map(sh=>sh.id===id?{...sh,[key]:value}:sh);
    setSettings(prev=>({...prev,workShifts:next}));
    if(sharedWorkShifts&&typeof setWorkSchedules==='function')setWorkSchedules(prev=>scfUpsertSharedShifts(prev,next,currentUser.name));
  };
  const publishWorkShifts=()=>{if(typeof setWorkSchedules!=='function')return;setWorkSchedules(prev=>scfUpsertSharedShifts(prev,workShifts,currentUser.name));window.showToast('Đã dùng các ca này cho mọi máy.','success');};
  const timeStatus=(type,t,shiftRef)=>{
    const sh=typeof shiftRef==='object'?shiftRef:workShifts.find(x=>x.id===shiftRef);
    if(!sh){
      if(type==='in'&&settings.start&&timeToMin(t)>timeToMin(settings.start))return 'Đi muộn';
      if(type==='out'&&settings.end&&timeToMin(t)<timeToMin(settings.end))return 'Về sớm';
      return 'Đúng giờ';
    }
    return scfShiftPunchStatus(type,t,sh);
  };
  const buildNote=(tStatus,faceMatched,gpsInfo)=>{
    const notes=[];
    if(tStatus&&tStatus!=='Đúng giờ')notes.push(tStatus);
    if(!faceMatched)notes.push('Khuôn mặt chưa khớp');
    if(!gpsInfo||gpsInfo.distance===null)notes.push('Chưa có GPS');
    else if(!gpsInfo.ok)notes.push('Ngoài vùng GPS');
    return notes.join(' • ');
  };
  const recentSame=myToday.find(r=>r.type===nextType&&Math.abs(timeToMin(timeNow())-timeToMin(r.time))<2);
  const updateAttendanceZone=(zoneId,patch)=>{
    setZoneDraftDirty(true);setZoneSaveError('');
    setSettings(prev=>({...prev,zones:{...(prev.zones||localAttendanceZones),[zoneId]:{...localAttendanceZones[zoneId],...(prev.zones?.[zoneId]||{}),...patch}}}));
  };
  const publishAttendanceZones=async()=>{
    if(!isAdmin||zoneSaving)return;
    setZoneSaving(true);setZoneSaveError('');setZoneDraftDirty(true);
    try{
      const zones=scfNormalizeAttendanceZones(localAttendanceZones);
      if(typeof saveAttendanceZones!=='function')throw new Error('Chưa tải được chức năng lưu vị trí. Hãy tải lại ứng dụng.');
      await saveAttendanceZones(zones);
      setZoneDraftDirty(false);
      window.showToast('Đã lưu vị trí chấm công trên máy chủ. Điện thoại nhân viên sẽ lấy vị trí này khi chấm công.','success',6500);
    }catch(error){setZoneSaveError(error.message||'Chưa lưu được vị trí lên máy chủ.');}
    finally{setZoneSaving(false);}
  };
  const requestGps=async(target='attendance',opts={})=>{
    const settingsZoneId=target==='settings-production'?'production':target==='settings-office'?'office':'';
    if(!navigator.geolocation){
      const warn=!window.isSecureContext
        ? 'GPS có thể bị chặn vì app đang mở ở dạng file cục bộ. Hãy thử mở qua HTTPS/GitHub Pages hoặc cấp lại quyền vị trí.'
        : 'Thiết bị hoặc trình duyệt này chưa hỗ trợ GPS.';
      setGpsMsg(warn);
      if(!opts.silentError)window.showToast(warn,'warn');
      return null;
    }
    return await new Promise(resolve=>{
      setGpsBusy(true);
      setGpsMsg(settingsZoneId?'Đang lấy vị trí để cập nhật '+attendanceZones[settingsZoneId].name+'...':'Đang lấy vị trí...');
      navigator.geolocation.getCurrentPosition(
        p=>{
          const nextPos={lat:p.coords.latitude,lon:p.coords.longitude,acc:Math.round(p.coords.accuracy||0)};
          setPos(nextPos);
          setGpsBusy(false);
          setGpsMsg('Đã lấy GPS lúc '+timeNow());
          if(settingsZoneId){
            updateAttendanceZone(settingsZoneId,{lat:+nextPos.lat.toFixed(6),lon:+nextPos.lon.toFixed(6)});
            window.showToast('Đã lấy GPS mới cho '+attendanceZones[settingsZoneId].name+'. Bấm Lưu vị trí lên máy chủ để áp dụng cho nhân viên.','info',6500);
          }else if(!opts.silentSuccess){
            window.showToast('Đã lấy GPS thành công.','success');
          }
          resolve(nextPos);
        },
        e=>{
          setGpsBusy(false);
          const warn=e&&e.code===1
            ? 'Bạn đã từ chối quyền vị trí. Hãy bật lại quyền GPS cho trình duyệt.'
            : !window.isSecureContext
              ? 'Không lấy được GPS. Khi mở app ở dạng file cục bộ, trình duyệt có thể chặn vị trí.'
              : 'Không lấy được GPS. Hãy cấp quyền vị trí cho trình duyệt rồi thử lại.';
          setGpsMsg(warn);
          if(!opts.silentError)window.showToast(warn,'error');
          resolve(null);
        },
        {enableHighAccuracy:true,timeout:12000,maximumAge:0}
      );
    });
  };
  const getGps=(target='attendance')=>{void requestGps(target);};
  const ensureSelfAttendance=()=>{
    if(canManage)return true;
    if(selectedEmpId===currentUser.id)return true;
    setEmpId(currentUser.id);
    setPreview('');
    setCap(null);
    return false;
  };
  const buildFaceTemplate=()=>scfBuildFaceTemplate(cap,currentUser.name);
  // V920: Admin lưu mẫu qua máy chủ (lưu được cả hồ sơ Admin & Ban Giám Đốc); tài khoản khác giữ cách cũ.
  const canAdminFaceServer=['admin','administrator'].includes(String(currentUser.role||'').toLowerCase())&&typeof serverSaveEmployeeFace==='function';
  const applyServerEmployee=(id,updated)=>{const apply=list=>(list||[]).map(item=>String(item.id)===String(id)?{...item,...(updated||{})}:item);if(typeof replaceEmployees==='function')replaceEmployees(apply);else setEmployees(apply);};
  const persistFaceTemplate=async template=>{
    if(!template)return false;
    if(canAdminFaceServer){
      const updated=await serverSaveEmployeeFace(emp.id,'replace',{faceTemplate:template});
      applyServerEmployee(emp.id,updated||{faceTemplate:{...template,samples:[]}});
      return true;
    }
    setEmployees(list=>list.map(e=>e.id===emp.id?{...e,faceTemplate:template}:e));
    return true;
  };
  const addFaceSample=async()=>{
    if(!canAdminFaceServer||faceSampleBusy)return;
    if(!tpl?.descriptor?.length){window.showToast('Hãy lưu mẫu chính trước.','warn');return;}
    if(!cap?.faceDescriptor?.length){window.showToast('Hãy chụp ảnh mẫu phụ trước.','warn');return;}
    if((tpl.samples||[]).length>=4){window.showToast('Đã đủ 4 mẫu phụ. Xóa mẫu phụ cũ trước khi thêm.','warn');return;}
    const issue=scfFaceQualityIssue(cap.faceQuality,{maxYaw:0.6});
    if(issue){window.showToast(issue,'warn',7000);return;}
    const own=scfFaceMinDistance(cap.faceDescriptor,tpl);
    if(!(own<=0.55)){window.showToast('Ảnh vừa chụp không giống mẫu chính của '+emp.name+'. Kiểm tra lại đúng người rồi chụp lại.','error',7000);return;}
    const other=(employees||[]).filter(item=>String(item.id)!==String(emp.id)).map(item=>({item,distance:scfFaceMinDistance(cap.faceDescriptor,item.faceTemplate)})).sort((a,b)=>a.distance-b.distance)[0];
    if(other&&other.distance<0.43&&other.distance<=own){window.showToast('Ảnh vừa chụp giống khuôn mặt của '+(other.item.name||other.item.id)+' ('+other.item.id+'). Không thêm để tránh kiosk nhận nhầm.','error',8000);return;}
    setFaceSampleBusy(true);
    try{
      const updated=await serverSaveEmployeeFace(emp.id,'add_sample',{sample:{descriptor:cap.faceDescriptor}});
      applyServerEmployee(emp.id,updated);setPreview('');setCap(null);
      window.showToast('Đã thêm mẫu phụ cho '+emp.name+' ('+((updated?.faceTemplate?.samples||[]).length)+'/4).','success');
    }catch(error){window.showToast(error.message||'Chưa thêm được mẫu phụ.','error',8000);}
    finally{setFaceSampleBusy(false);}
  };
  const clearFaceSamples=async()=>{
    if(!canAdminFaceServer||faceSampleBusy||!(tpl?.samples||[]).length)return;
    if(!await window.scfConfirm('Xóa tất cả mẫu phụ của '+emp.name+'? Mẫu chính vẫn giữ.','Xóa mẫu phụ',true,'Xóa mẫu phụ'))return;
    setFaceSampleBusy(true);
    try{const updated=await serverSaveEmployeeFace(emp.id,'clear_samples');applyServerEmployee(emp.id,updated);window.showToast('Đã xóa mẫu phụ của '+emp.name+'.','success');}
    catch(error){window.showToast(error.message||'Chưa xóa được mẫu phụ.','error',8000);}
    finally{setFaceSampleBusy(false);}
  };
  const registerOwnFaceTemplate=async template=>{
    if(!template||canManage||String(emp?.id||'')!==String(currentUser?.id||''))throw new Error('Chỉ được tự đăng ký khuôn mặt cho chính tài khoản đang đăng nhập.');
    const updated=await serverRegisterOwnFace(template);
    replaceEmployees?.(list=>(list||[]).map(employee=>String(employee.id)===String(updated.id)?{...employee,...updated}:employee));
    window.__SCF_CURRENT_EMPLOYEE=updated;
    return updated.faceTemplate||template;
  };
  const clearFaceTemplate=()=>{
    if(!ensureSelfAttendance())return;
    if(needEmp()){window.showToast('Hãy chọn nhân viên trước.','warn');return;}
    setEmployees(list=>list.map(e=>e.id===emp.id?{...e,faceTemplate:null}:e));
    setPreview('');
    setCap(null);
  };
  const saveTemplate=()=>{
    if(!ensureSelfAttendance())return;
    if(needEmp()){window.showToast('Hãy chọn nhân viên trước.','warn');return;}
    if(!cap){window.showToast('Hãy chụp khuôn mặt trước.','warn');return;}
    const issue=scfFaceQualityIssue(cap.faceQuality);
    if(issue){window.showToast(issue,'warn',7000);return;}
    const template=buildFaceTemplate();
    Promise.resolve(persistFaceTemplate(template)).then(()=>window.showToast('Đã lưu khuôn mặt mẫu cho '+emp.name,'success')).catch(error=>window.showToast(error.message||'Chưa lưu được khuôn mặt mẫu.','error',8000));
  };
  const showPunchInvalidMessage=(faceValid,gpsValid,distance)=>{
    if(!faceValid&&!gpsValid){
      window.showToast('Khuôn mặt và GPS chưa hợp lệ, bạn chưa vào ca được.','error',5000);
      return;
    }
    if(!faceValid){
      window.showToast('Khuôn mặt chưa hợp lệ, bạn chưa vào ca được.','error',5000);
      return;
    }
    if(!gpsValid){
      window.showToast('Bạn chưa ở vị trí chấm công theo quy định, nên chưa chấm công được.','error',6000);
    }
  };
  const punch=async()=>{
    if(punchBusy)return;
    if(!ensureSelfAttendance())return;
    if(needEmp()){window.showToast('Hãy chọn nhân viên cần chấm công.','info');return;}
    if(!emp||!emp.id){window.showToast('Chưa xác định được nhân viên chấm công.','error');return;}
    if(!cap){window.showToast('Hãy chụp khuôn mặt khi chấm công.','warn');return;}
    setPunchBusy(true);
    try{
      let workingZone=activeAttendanceZone;
      try{
        const published=typeof loadAttendanceZones==='function'?await loadAttendanceZones():company?.attendanceZones;
        if(!published?.zones)throw new Error('Admin chưa lưu vị trí chấm công dùng chung. Nhờ Admin mở Cài đặt chấm công và bấm Lưu vị trí lên máy chủ.');
        workingZone=scfEmployeeAttendanceZone(emp,scfNormalizeAttendanceZones(published.zones));
      }catch(error){window.showToast(error.message||'Chưa tải được vị trí chấm công từ máy chủ.','error',7500);return;}
      if(recentSame){
        if(!isAdmin){window.showToast('Nhân viên vừa chấm công gần đây, hệ thống không lưu trùng.','warn',5000);return;}
        const ok=await window.scfConfirm('Nhân viên vừa có bản ghi '+(nextType==='in'?'vào ca':'ra ca')+' gần đây. Vẫn lưu tiếp?','Bản ghi gần trùng');
        if(!ok)return;
      }
      let workingTemplate=tpl;
      let workingPos=isAdmin?pos:null;
      const firstFaceEnrollment=!workingTemplate;
      if(firstFaceEnrollment){
        if(canManage||String(emp.id)!==String(currentUser.id)){
          window.showToast('Nhân viên này chưa có khuôn mặt mẫu. Hãy đăng ký tại Cài đặt chấm công.','error',6000);
          return;
        }
        if(!workingPos)workingPos=await requestGps('attendance',{silentSuccess:true});
        if(!workingPos){
          window.showToast('Lần đăng ký đầu cần GPS hợp lệ. Hãy bật vị trí rồi thử lại.','warn',6000);
          return;
        }
        const enrollmentGps=gpsStatus(workingPos,workingZone);
        if(!enrollmentGps.ok){
          window.showToast('Chỉ được đăng ký khuôn mặt lần đầu tại '+workingZone.name+'. Cách vị trí quy định '+enrollmentGps.distance+'m; bán kính '+workingZone.radius+'m.','error',7500);
          return;
        }
        const enrollIssue=scfFaceQualityIssue(cap.faceQuality);
        if(enrollIssue){window.showToast(enrollIssue,'warn',7000);setPreview('');setCap(null);return;}
        const confirmed=await window.scfConfirm('Dùng ảnh vừa chụp làm khuôn mặt mẫu của '+String(emp.name||'tài khoản này')+'? Sau khi đăng ký, chỉ Admin mới có thể thay đổi mẫu mặt.','Đăng ký khuôn mặt lần đầu');
        if(!confirmed)return;
        try{
          workingTemplate=await registerOwnFaceTemplate(buildFaceTemplate());
          window.showToast('Đã đăng ký khuôn mặt lần đầu cho '+emp.name+'.','success',4500);
        }catch(error){
          window.showToast(error?.message||'Không đăng ký được khuôn mặt. Hãy thử lại.','error',6500);
          return;
        }
      }
      const workingMatch=faceMatchResult(cap,workingTemplate);
      const workingScore=workingMatch.score;
      const workingFaceOk=!!workingTemplate&&!!cap&&workingMatch.ok;
      if(!workingFaceOk){
        window.showToast('Bạn không phải là '+String(emp.name||'nhân viên này').toUpperCase()+'.','error',6500);
        setPreview('');setCap(null);
        return;
      }
      if(!workingPos){
        workingPos=await requestGps('attendance',{silentSuccess:true});
        if(!workingPos){
          window.showToast('Chưa lấy được GPS nên chưa thể chấm công.','warn');
          return;
        }
      }
      const now=timeNow();
      const g=gpsStatus(workingPos,workingZone);
      if(!g.ok){
        window.showToast('Chưa đúng vị trí: đang áp dụng '+workingZone.name+' cho bộ phận '+employeeDepartmentLabel(emp)+'. Cách vị trí quy định '+g.distance+'m; bán kính '+workingZone.radius+'m.','error',8500);
        return;
      }
      const tStatus=timeStatus(nextType,now,activeWorkShift);
      // V958: in tên + giờ chấm lên ảnh trước khi lưu.
      const stampedImage=await scfStampAttendancePhoto(cap.image,{name:emp.name,empId:emp.id,type:nextType,date:isoDate(),time:now,zone:workingZone.name});
      const storedPhoto=await scfStoreAttendancePhoto(stampedImage);
      const rec={
        id:'CC'+uid(),
        empId:emp.id,
        empName:emp.name,
        dept:emp.dept||'',
        date:isoDate(),
        time:now,
        type:nextType,
        workShiftId:activeWorkShift?.id||'',
        workShiftName:activeWorkShift?.name||'',
        workShiftStart:activeWorkShift?.start||'',
        workShiftEnd:activeWorkShift?.end||'',
        timeStatus:tStatus,
        faceScore:workingScore,
        faceOk:workingFaceOk,
        lat:workingPos.lat,
        lon:workingPos.lon,
        accuracy:workingPos.acc,
        distance:g.distance,
        gpsOk:g.ok,
        attendanceZoneId:workingZone.id,
        attendanceZoneName:workingZone.name,
        photo:storedPhoto.photo,
        photoPath:storedPhoto.photoPath,
        status:'valid',
        note:[buildNote(tStatus,workingFaceOk,g),firstFaceEnrollment?'Đăng ký khuôn mặt lần đầu':'',nextType==='in'&&plannedToday.off?'Làm ngày nghỉ theo lịch':''].filter(Boolean).join(' • '),
        faceEnrollment:firstFaceEnrollment,
        createdBy:currentUser.name,
        createdAt:fmtDT()
      };
      setAttendance(p=>[rec,...p]);
      setLastPunchShare(rec);
      setPreview('');
      setCap(null);
      window.showToast((nextType==='in'?'Vào ca':'Ra ca')+' '+(activeWorkShift?.name||'')+' thành công lúc '+shortTime(now)+(tStatus==='Đúng giờ'?'':' - '+tStatus),'success',5500);
    }finally{
      setPunchBusy(false);
      setPunchPending(false);
    }
  };
  const handlePunchClick=()=>{
    if(punchBusy)return;
    if(!ensureSelfAttendance())return;
    if(needEmp()){window.showToast('Hãy chọn nhân viên cần chấm công.','info');return;}
    if(!cap){
      setPunchPending(true);
      setCameraAutoOpenSignal(s=>s+1);
      if(!pos&&!gpsBusy)void requestGps('attendance',{silentSuccess:true,silentError:true});
      window.showToast('Camera đang mở. Chụp khuôn mặt để tiếp tục vào ca.','info',3500);
      return;
    }
    void punch();
  };
  useEffect(()=>{
    if(!punchPending||!cap||punchBusy)return;
    void punch();
  },[punchPending,cap,punchBusy]);
  const handleFaceCapture=capture=>{
    setCap(capture);
    if(section==='punch'||!isAdmin)setPunchPending(true);
  };
  const filtered=periodRecords.filter(r=>!q||[r.empId,r.empName,r.dept,r.status,r.workShiftName,r.type==='in'?'vào ca':'ra ca',r.timeStatus||timeStatus(r.type,r.time,r.workShiftId),r.note,r.createdBy].some(x=>String(x||'').toLowerCase().includes(q.toLowerCase())));
  const stat={in:periodRecords.filter(r=>r.type==='in').length,out:periodRecords.filter(r=>r.type==='out').length,valid:periodRecords.filter(r=>r.status==='valid').length,review:periodRecords.filter(r=>r.status!=='valid').length,late:periodRecords.filter(r=>(r.timeStatus||timeStatus(r.type,r.time,r.workShiftId))==='Đi muộn').length,early:periodRecords.filter(r=>(r.timeStatus||timeStatus(r.type,r.time,r.workShiftId))==='Về sớm').length};
  const exportRows=filtered.map(r=>({date:r.date,time:r.time,empId:r.empId,empName:r.empName,dept:r.dept,workShift:r.workShiftName||'',type:r.type==='in'?'Vào ca':'Ra ca',timeStatus:r.timeStatus||timeStatus(r.type,r.time,r.workShiftId),faceScore:r.faceScore,gps:r.gpsOk?'Hợp lệ':'Ngoài vùng',distance:r.distance,status:r.status,note:r.note||''}));
  const monthlyRecords=scopedAttendance.filter(r=>String(r.date||'').startsWith(month)&&r.status==='valid');
  const calcWorkHours=rows=>{
    const sorted=[...rows].sort((a,b)=>(String(a.date||'')+'T'+String(a.time||'')).localeCompare(String(b.date||'')+'T'+String(b.time||'')));
    let open=null,totalMinutes=0,overtimeMinutes=0;
    sorted.forEach(record=>{
      if(record.type==='in'){open=record;return;}
      if(record.type!=='out'||!open)return;
      const start=Date.parse(String(open.date||'')+'T'+String(open.time||'00:00'));
      let end=Date.parse(String(record.date||'')+'T'+String(record.time||'00:00'));
      if(!Number.isFinite(start)||!Number.isFinite(end)){open=null;return;}
      if(end<=start)end+=86400000;
      const minutes=Math.round((end-start)/60000);
      if(minutes>0&&minutes<=24*60){
        totalMinutes+=minutes;
        const workShift=workShifts.find(shift=>shift.id===open.workShiftId)||workShifts.find(shift=>shift.id===record.workShiftId);
        if(workShift){
          let standard=timeToMin(workShift.end)-timeToMin(workShift.start);
          if(standard<=0)standard+=24*60;
          overtimeMinutes+=Math.max(0,minutes-standard);
        }
      }
      open=null;
    });
    return {hours:Math.round(totalMinutes/60*100)/100,overtime:Math.round(overtimeMinutes/60*100)/100};
  };
  const monthlyEmployeeIds=canManage
    ?Array.from(new Set([...employees.map(e=>e.id),...monthlyRecords.map(r=>r.empId)])).filter(Boolean)
    :[currentUser.id];
  const monthRequests=(attendanceRequests||[]).filter(item=>String(item.date||'').startsWith(month));
  const monthlyRows=monthlyEmployeeIds.map(id=>{
    const employee=employees.find(e=>e.id===id)||{};
    const rows=monthlyRecords.filter(r=>r.empId===id);
    const workDays=new Set(rows.map(r=>r.date).filter(Boolean)).size;
    const workHours=calcWorkHours(rows);
    const hourlyRate=Number(settings.hourlyRates?.[id])||0;
    return {
      id,
      name:employee.name||rows[0]?.empName||id,
      dept:employee.dept||rows[0]?.dept||'',
      workDays,
      inCount:rows.filter(r=>r.type==='in').length,
      outCount:rows.filter(r=>r.type==='out').length,
      hours:workHours.hours,
      overtime:workHours.overtime,
      hourlyRate,
      wage:Math.round(workHours.hours*hourlyRate),
      late:rows.filter(r=>(r.timeStatus||timeStatus(r.type,r.time,r.workShiftId))==='Đi muộn').length,
      early:rows.filter(r=>(r.timeStatus||timeStatus(r.type,r.time,r.workShiftId))==='Về sớm').length,
      requestCount:monthRequests.filter(item=>String(item.empId)===String(id)).length,
      requestApproved:monthRequests.filter(item=>String(item.empId)===String(id)&&item.status==='approved').length
    };
  }).filter(r=>r.workDays||!canManage).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
  const monthlyExportRows=monthlyRows.map(r=>({empId:r.id,empName:r.name,dept:r.dept,month,workDays:r.workDays,inCount:r.inCount,outCount:r.outCount,hours:r.hours,overtime:r.overtime,hourlyRate:r.hourlyRate,wage:r.wage,late:r.late,early:r.early,requests:r.requestCount||0}));
  const zaloText=()=>{
    const periodLabel=periodMode==='month'?'thang '+month:vnDateFromISO(day||isoDate());
    const lines=['SCF - Bao cao cham cong '+periodLabel,'Vao ca: '+stat.in+' | Ra ca: '+stat.out+' | Hop le: '+stat.valid+' | Can duyet: '+stat.review+' | Di muon: '+stat.late+' | Ve som: '+stat.early];
    filtered.slice(0,25).forEach(r=>lines.push((r.type==='in'?'VAO':'RA')+' '+shortTime(r.time)+' - '+r.empName+' ('+r.empId+') - mat '+r.faceScore+'% - GPS '+(r.distance??'--')+'m - '+(r.status==='valid'?'hop le':'can duyet')));
    if(filtered.length>25)lines.push('... va '+(filtered.length-25)+' ban ghi khac.');
    return lines.join('\n');
  };
  const copyZalo=async()=>{const txt=zaloText();try{await navigator.clipboard.writeText(txt);window.showToast('Đã sao chép. Mở Zalo và dán vào nhóm.','success');}catch(e){prompt('Sao chép nội dung này để gửi Zalo:',txt);}};
  const shareZalo=async()=>{const txt=zaloText();if(navigator.share){try{await navigator.share({title:'Báo cáo chấm công SCF',text:txt});}catch(e){}}else copyZalo();};
  const punchShareText=record=>{
    if(!record)return '';
    return 'Tên nhân viên: '+record.empName+'\nNgày '+vnDateFromISO(record.date)+' '+(record.type==='in'?'đi làm lúc ':'ra về lúc ')+shortTime(record.time);
  };
  const sharePunchZalo=async record=>{
    const txt=punchShareText(record);
    if(!txt)return;
    if(navigator.share){
      try{
        await navigator.share({title:'Chấm công - '+record.empName,text:txt});
        return;
      }catch(e){
        if(e&&e.name==='AbortError')return;
      }
    }
    try{
      await navigator.clipboard.writeText(txt);
      window.showToast('Đã sao chép nội dung. Mở Zalo, chọn nhóm và dán để gửi.','success',5500);
    }catch(e){
      prompt('Sao chép nội dung này để gửi Zalo:',txt);
    }
  };
  const punchShareCard=()=>lastPunchShare&&h('div',{className:'card',style:{margin:'12px 0',padding:14,border:'1px solid #B7DFC8',background:'#F2FBF6'}},
    h('div',{style:{fontWeight:700,color:'#17633B',marginBottom:6}},h('i',{className:'ti ti-circle-check'}),' Chấm công thành công'),
    h('div',{style:{whiteSpace:'pre-line',lineHeight:1.55,marginBottom:10}},punchShareText(lastPunchShare)),
    h('button',{className:'bp',onClick:()=>sharePunchZalo(lastPunchShare)},h('i',{className:'ti ti-brand-zalo'}),' Chia sẻ Zalo')
  );
  const sendWebhook=async()=>{if(!zaloWebhook){window.showToast('Chưa nhập webhook Zalo/server trung gian.','warn');return;}try{await fetch(zaloWebhook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:zaloText(),date:day,records:filtered})});window.showToast('Đã gửi dữ liệu sang webhook.','success');}catch(e){window.showToast('Không gửi được webhook. Kiểm tra đường dẫn hoặc CORS.','error');}};
  const applyGpsToSettings=zoneId=>{
    getGps('settings-'+zoneId);
  };
  const resetGpsSettings=zoneId=>{
    updateAttendanceZone(zoneId,{lat:W_LAT,lon:W_LON,radius:300});
    window.showToast('Đã đưa '+attendanceZones[zoneId].name+' về mặc định Sông Công.','success');
  };
  const renderAttendanceZoneEditor=zoneId=>{
    const zone=attendanceZones[zoneId];
    return h('div',{className:'sc attendance-zone-card',key:zoneId},
      h('div',{style:{fontWeight:700,color:'var(--pri3)',marginBottom:3}},zone.name),
      h('div',{style:{fontSize:12,color:'var(--tx2)',marginBottom:10}},zone.description),
      h('div',{className:'g3 attendance-zone-fields'},
        h(F,{label:'Vĩ độ'},h('input',{disabled:zoneSaving,value:zone.lat,onChange:e=>updateAttendanceZone(zoneId,{lat:numFmt(e.target.value)})})),
        h(F,{label:'Kinh độ'},h('input',{disabled:zoneSaving,value:zone.lon,onChange:e=>updateAttendanceZone(zoneId,{lon:numFmt(e.target.value)})})),
        h(F,{label:'Bán kính (m)'},h('input',{disabled:zoneSaving,value:zone.radius,onChange:e=>updateAttendanceZone(zoneId,{radius:numFmt(e.target.value)})}))
      ),
      h('div',{className:'attendance-zone-actions'},
        h('button',{type:'button',className:'attendance-zone-gps-button',onClick:()=>applyGpsToSettings(zoneId),disabled:gpsBusy||zoneSaving},h('i',{className:'ti '+(gpsBusy?'ti-loader-2 spin':'ti-current-location')}),gpsBusy?' Đang lấy GPS...':' Dùng GPS hiện tại'),
        h('button',{type:'button',className:'attendance-zone-default-button',disabled:zoneSaving,onClick:()=>resetGpsSettings(zoneId)},'Mặc định Sông Công')
      )
    );
  };
  const approveAttendanceRecord=id=>{
    const lockedRecord=attendance.find(x=>x.id===id);
    if(lockedRecord&&scfAttendanceLocked(attendanceClosings,lockedRecord.empId,lockedRecord.date)){window.showToast(scfAttendanceLockedMessage(lockedRecord.date),'warn',7000);return;}
    setAttendance(p=>p.map(x=>x.id===id?{...x,status:'valid',approvedBy:currentUser.name,approvedAt:fmtDT()}:x));
    window.showToast('Đã duyệt bản ghi chấm công.','success');
  };
  const renderAttendanceHistory=allowActions=>h('div',{className:'card attendance-history-card'},
    h('div',{className:'attendance-manager-title'},'Danh sách vào / ra'),
    h('div',{className:'attendance-report-filters'},
      h(SearchBar,{value:q,onChange:setQ,placeholder:'Tìm nhân viên, bộ phận...'}),
      h('select',{value:periodMode,onChange:e=>setPeriodMode(e.target.value)},
        h('option',{value:'day'},'Theo ngày'),
        h('option',{value:'month'},'Theo tháng')
      ),
      periodMode==='month'
        ?h('input',{type:'month',value:month,onChange:e=>setMonth(e.target.value||isoDate().slice(0,7))})
        :h('input',{type:'date',value:day,onChange:e=>setDay(e.target.value)}),
      h(ExportBtn,{onClick:()=>xlsxExport(exportRows,[['date','Ngày'],['time','Giờ'],['empId','Mã NV'],['empName','Nhân viên'],['dept','Bộ phận'],['workShift','Ca làm việc'],['type','Loại'],['timeStatus','Giờ công'],['faceScore','Điểm mặt'],['gps','GPS'],['distance','Khoảng cách'],['status','Trạng thái'],['note','Ghi chú']],'Cham_cong_'+(periodMode==='month'?month:(day||isoDate())))})
    ),
    h('div',{className:'attendance-period-stats'},
      [['Vào ca',stat.in],['Ra ca',stat.out],['Hợp lệ',stat.valid],['Cần duyệt',stat.review],['Đi muộn',stat.late],['Về sớm',stat.early]].map(x=>h('div',{key:x[0]},h('span',null,x[0]),h('b',null,x[1])))
    ),
    h('div',{className:'tw'},
      h('table',null,
        h('thead',null,h('tr',null,...['Ngày','Giờ','Ảnh','Nhân viên','Ca làm việc','Loại','Giờ công','Mặt','GPS','Trạng thái','Ghi chú',''].map(c=>h('th',{key:c},c)))),
        h('tbody',null,filtered.length?filtered.map(r=>h('tr',{key:r.id},
          h('td',null,vnDateFromISO(r.date)),h('td',null,shortTime(r.time)),
          h('td',null,r.photo?h('button',{type:'button',className:'attendance-punch-thumb','aria-label':'Xem ảnh chấm công của '+r.empName+' lúc '+shortTime(r.time),onClick:()=>setPunchViewer(r)},h('img',{src:r.photo,alt:'Ảnh chấm công '+r.empName})):h('span',{style:{color:'var(--tx2)'}},'—')),
          h('td',null,h('div',{style:{fontWeight:500}},r.empName),h('div',{style:{fontSize:11,color:'var(--tx2)'}},r.empId+' • '+r.dept)),
          h('td',null,r.workShiftName||'—'),
          h('td',null,r.type==='in'?'Vào ca':'Ra ca'),
          h('td',null,h('span',{className:'badge',style:{background:(r.timeStatus||timeStatus(r.type,r.time,r.workShiftId))==='Đúng giờ'?'#EAF3DE':'#FAEEDA',color:(r.timeStatus||timeStatus(r.type,r.time,r.workShiftId))==='Đúng giờ'?'#3B6D11':'#854F0B'}},r.timeStatus||timeStatus(r.type,r.time,r.workShiftId))),
          h('td',null,r.source==='request'?h('span',{style:{color:'var(--tx2)'}},'Theo đơn'):h('span',{style:{color:r.faceOk?'#2d6a4f':'#A32D2D',fontWeight:600}},r.faceScore+'%')),
          h('td',null,r.source==='request'?'—':h('span',{style:{color:r.gpsOk?'#2d6a4f':'#A32D2D'}},(r.distance??'—')+'m')),
          h('td',null,h('span',{className:'badge',style:{background:r.status==='valid'?'#EAF3DE':'#FAEEDA',color:r.status==='valid'?'#3B6D11':'#854F0B'}},r.status==='valid'?'Hợp lệ':'Cần duyệt')),
          h('td',null,h('div',{style:{fontSize:12,color:r.note?'var(--tx)':'var(--tx2)',maxWidth:240,lineHeight:1.45}},r.note||'—')),
          h('td',null,allowActions&&h('div',{style:{display:'flex',gap:4}},
            r.status!=='valid'&&h('button',{style:{fontSize:11,padding:'4px 8px'},onClick:()=>approveAttendanceRecord(r.id)},'Duyệt'),
            isAdmin&&h('button',{className:'bdel',onClick:()=>scfAttendanceLocked(attendanceClosings,r.empId,r.date)?window.showToast(scfAttendanceLockedMessage(r.date),'warn',7000):window.scfConfirm('Bạn có chắc muốn xóa bản ghi chấm công này?','Xóa bản ghi',true).then(ok=>{if(ok){setAttendance(p=>p.filter(x=>x.id!==r.id));window.showToast('Đã xóa bản ghi','success');}})},'Xóa')
          ))
        )):h('tr',null,h('td',{colSpan:12,className:'empty-st'},'Chưa có bản ghi chấm công trong thời gian đã chọn')))
      )
    ),
    punchViewer&&(()=>{
      const r=punchViewer,person=(employees||[]).find(item=>String(item.id)===String(r.empId)),registered=person?.faceTemplate?.image||'';
      const sourceLabel=r.source==='request'?'Bổ sung theo đơn · duyệt bởi '+(r.approvedBy||''):r.source==='kiosk'?'Kiosk tự nhận diện':r.createdBy&&r.createdBy!==r.empName?'Chấm hộ bởi '+r.createdBy:'Tự chấm trên điện thoại';
      return h(Modal,{title:'Ảnh chấm công · '+(r.empName||r.empId),onClose:()=>setPunchViewer(null)},
        h('div',{className:'attendance-punch-viewer'},
          h('div',{className:'attendance-punch-viewer-photos'},
            h('figure',null,h('img',{src:r.photo,alt:'Ảnh lúc chấm công của '+(r.empName||r.empId)}),h('figcaption',null,'Lúc chấm công · '+vnDateFromISO(r.date)+' '+shortTime(r.time))),
            h('figure',null,registered?h('img',{src:registered,alt:'Mẫu đã đăng ký của '+(r.empName||r.empId)}):h('div',{className:'attendance-face-empty'},'Chưa có ảnh mẫu'),h('figcaption',null,'Mẫu khuôn mặt đã đăng ký'))
          ),
          h('div',{className:'attendance-punch-viewer-info'},
            h('div',null,h('span',null,'Nhân viên'),h('b',null,(r.empName||'')+' · '+r.empId)),
            h('div',null,h('span',null,'Thời điểm'),h('b',null,vnDateFromISO(r.date)+' lúc '+String(r.time||'').slice(0,8))),
            h('div',null,h('span',null,'Loại'),h('b',null,(r.type==='in'?'Vào ca':'Ra ca')+(r.workShiftName?' · '+r.workShiftName:''))),
            h('div',null,h('span',null,'Cách chấm'),h('b',null,sourceLabel)),
            h('div',null,h('span',null,'Điểm khớp mặt'),h('b',{style:{color:r.faceOk?'#2d6a4f':'#A32D2D'}},(r.faceScore??'—')+'%')),
            h('div',null,h('span',null,'GPS'),h('b',{style:{color:r.gpsOk?'#2d6a4f':'#A32D2D'}},(r.distance??'—')+'m'+(r.attendanceZoneName?' · '+r.attendanceZoneName:''))),
            h('div',null,h('span',null,'Trạng thái'),h('b',null,r.status==='valid'?'Hợp lệ':'Cần duyệt')),
            r.photoLocalOnly&&h('div',null,h('span',null,'Ghi chú ảnh'),h('b',null,'Ảnh nhỏ (lúc lưu không lên được kho ảnh)'))
          )
        )
      );
    })()
  );
  const renderMonthlyReport=()=>h('div',{className:'card attendance-monthly-card'},
    h('div',{className:'attendance-report-head'},
      h('div',null,h('div',{className:'attendance-manager-title'},canManage?'Báo công theo tháng':'Báo cáo ngày công của tôi'),h('div',{className:'attendance-report-note'},'Số ngày công được tính theo các ngày có bản ghi chấm công hợp lệ.')),
      h('div',{className:'attendance-month-actions'},
        h('input',{type:'month',value:month,onChange:e=>setMonth(e.target.value||isoDate().slice(0,7))}),
        // V918: nhân viên (không quản lý) không có nút Xuất Excel ở Báo cáo ngày công của tôi.
        canManage&&h(ExportBtn,{onClick:()=>xlsxExport(monthlyExportRows,[['empId','Mã NV'],['empName','Nhân viên'],['dept','Bộ phận'],['month','Tháng'],['workDays','Ngày công'],['inCount','Lượt vào'],['outCount','Lượt ra'],['hours','Tổng giờ'],['overtime','Tăng ca'],['hourlyRate','Lương giờ'],['wage','Tiền công'],['late','Đi muộn'],['early','Về sớm'],['requests','Đơn giải trình']],'Bao_cong_thang_'+month)})
      )
    ),
    h('div',{className:'tw'},h('table',null,
      h('thead',null,h('tr',null,...['Nhân viên','Bộ phận','Ngày công','Lượt vào','Lượt ra','Tổng giờ','Tăng ca','Lương giờ','Tiền công','Đi muộn','Về sớm','Đơn giải trình'].map(c=>h('th',{key:c},c)))),
      h('tbody',null,monthlyRows.length?monthlyRows.map(r=>h('tr',{key:r.id},
        h('td',null,h('b',null,r.name),h('div',{style:{fontSize:11,color:'var(--tx2)'}},r.id)),
        h('td',null,r.dept||'—'),h('td',null,h('b',null,r.workDays)),h('td',null,r.inCount),h('td',null,r.outCount),h('td',null,h('b',null,r.hours)),h('td',null,r.overtime||'—'),h('td',null,r.hourlyRate?r.hourlyRate.toLocaleString('vi-VN')+'đ':'—'),h('td',null,h('b',null,r.wage?r.wage.toLocaleString('vi-VN')+'đ':'—')),h('td',null,r.late),h('td',null,r.early),h('td',{title:'Đã duyệt / tổng số đơn trong tháng'},r.requestCount?r.requestApproved+'/'+r.requestCount:'—')
      )):h('tr',null,h('td',{colSpan:12,className:'empty-st'},'Tháng này chưa có dữ liệu chấm công')))
    ))
  );
  if(section==='report'){
    if(!canManage){
      return h('div',{className:'attendance-personal-report'},
        h('div',{className:'ptitle'},h('i',{className:'ti ti-report-analytics'}),reportTitle),
        onKPI4P&&h('button',{type:'button',className:'bs',onClick:onKPI4P},'KPI & Lương 4P — đối chiếu chấm công'),
        renderMyClosing(),
        renderRequests('mine'),
        renderMonthlyReport()
      );
    }
    const pendingRows=attendance.filter(r=>(isAdmin||managerEmployeeIds.has(r.empId))&&r.status!=='valid').sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
    return h('div',{className:'attendance-manager-page'},
      h('div',{className:'ptitle'},h('i',{className:'ti ti-report-analytics'}),reportTitle),
        onKPI4P&&h('button',{type:'button',className:'bs',onClick:onKPI4P},'KPI & Lương 4P — đối chiếu chấm công'),
        renderMyClosing(),
      pendingRows.length>0&&h('div',{className:'card'},
        h('div',{className:'attendance-manager-title'},'Bản ghi cần duyệt'),
        h('div',{className:'attendance-manager-approvals'},pendingRows.map(r=>h('div',{className:'attendance-approval-row',key:r.id},
          h('div',null,h('b',null,r.empName||r.empId),h('span',null,vnDateFromISO(r.date)+' • '+shortTime(r.time)+' • '+(r.type==='in'?'Vào ca':'Ra ca'))),
          h('button',{className:'bp',onClick:()=>approveAttendanceRecord(r.id)},h('i',{className:'ti ti-check'}),'Duyệt')
        )))
      ),
      renderRequests('review'),
      !isAdmin&&renderRequests('mine'),
      renderAttendanceHistory(true),
      renderMonthlyReport()
    );
  }
  if(section==='settings'){
    if(!isAdmin)return null;
    if(kioskOpen&&sharedAttendanceZones&&!zoneDraftDirty)return h(AttendanceKiosk,{employees,attendance,setAttendance,currentUser,attendanceZones:sharedAttendanceZones,workShifts,workSchedules,onClose:()=>{try{sessionStorage.removeItem('scf_attendance_kiosk_active');}catch{}setKioskOpen(false);onKioskExit?.();}});
    return h('div',{className:'attendance-settings-page'},
      h('div',{className:'ptitle'},h('i',{className:'ti ti-settings'}),'Cài đặt chấm công'),
      h('div',{className:'card',style:{marginBottom:'1rem'}},
        h('div',{className:'attendance-manager-title'},'Điện thoại chấm công tại cửa vào'),
        h('p',{style:{fontSize:13,color:'var(--tx2)'}},'Mở chế độ kiosk trên điện thoại đặt cố định. Cần đăng ký khuôn mặt mẫu cho nhân viên, cấp quyền camera và GPS một lần. Nhân viên chỉ cần đứng trước máy, nhắm mắt khoảng 1 giây rồi mở.'),
        h('p',{style:{fontSize:13,color:'#92400e',background:'#fffbeb',padding:'9px 12px',borderRadius:8}},'Bản thử nghiệm: cần có người giám sát. Chưa đặt điện thoại đăng nhập Admin ở cửa không người trông; phiên kiosk chuyên dụng và chống ảnh/video giả cần hoàn thiện trước khi vận hành chính thức.'),
        h('button',{className:'bp',disabled:!sharedAttendanceZones||zoneDraftDirty||zoneSaving,onClick:()=>{try{sessionStorage.setItem('scf_attendance_kiosk_active','1');}catch{}setKioskOpen(true);}},h('i',{className:'ti ti-face-id'}),' Mở kiosk tự nhận diện')
      ),
      h('div',{className:'att-grid'},
        h('div',{className:'card attendance-face-settings-card'},
          h(F,{label:'Nhân viên đăng ký khuôn mặt'},h('select',{value:empId,onChange:e=>{setEmpId(e.target.value);setPreview('');setCap(null);}},
            h('option',{value:''},'— Chọn nhân viên —'),employees.map(e=>h('option',{key:e.id,value:e.id},e.id+' - '+e.name))
          )),
          h('div',{className:'attendance-face-tips'},
            h('b',null,'Cách đăng ký để kiosk nhận nhanh và đúng'),
            h('ul',null,
              h('li',null,'Đủ sáng, đèn chiếu vào mặt; không đứng quay lưng ra cửa sổ hay đèn (ngược sáng).'),
              h('li',null,'Nhìn thẳng, mặt chiếm khoảng nửa khung hình, cách camera 40–60 cm.'),
              h('li',null,'Bỏ khẩu trang, kính râm, mũ che trán. Mỗi người chỉ đăng ký bằng khuôn mặt của chính mình.'),
              h('li',null,'Lưu mẫu chính xong, chụp thêm 2–4 mẫu phụ: hơi quay trái, hơi quay phải, có/không đeo kính, lúc sáng/lúc tối.')
            )
          ),
          empId?h(CameraBox,{preview,setPreview,template:tpl,setTemplate:clearFaceTemplate,onCapture:handleFaceCapture,autoOpenSignal:cameraAutoOpenSignal}):h('div',{className:'attendance-manager-placeholder'},'Chọn nhân viên để đăng ký khuôn mặt mẫu.'),
          empId&&h('div',{className:'sc',style:{marginTop:10}},
            h('div',{className:'att-panel-head'},
              h('div',null,h('div',{style:{fontWeight:600}},emp.name),h('div',{style:{fontSize:12,color:'var(--tx2)'}},emp.id+' • '+(emp.dept||''))),
              h('span',{className:'badge',style:{background:tpl?'#EAF3DE':'#FAEEDA',color:tpl?'#3B6D11':'#854F0B'}},tpl?'Đã có mẫu mặt':'Chưa có mẫu')
            ),
            h('button',{className:'bp',onClick:saveTemplate,disabled:!cap,style:{marginTop:10}},h('i',{className:'ti ti-id'}),tpl?' Thay mẫu chính':' Lưu khuôn mặt mẫu'),
            tpl&&canAdminFaceServer&&h('div',{className:'attendance-face-samples'},
              h('div',null,h('b',null,'Mẫu khuôn mặt: 1 chính + '+((tpl.samples||[]).length)+' phụ'),' (tối đa 4 phụ). Máy so với mẫu gần nhất.'),
              // V958: hướng dẫn chụp đủ 2–3 mẫu phụ để nhận diện chính xác hơn.
              h('div',{className:'attendance-face-sample-guide'+((tpl.samples||[]).length>=2?' done':'')},
                h('b',null,(tpl.samples||[]).length>=2?'Đã đủ mẫu phụ khuyến nghị.':'Nên chụp thêm ít nhất 2 mẫu phụ ('+((tpl.samples||[]).length)+'/2):'),
                h('ol',null,h('li',null,'Hơi nghiêng mặt sang trái'),h('li',null,'Hơi nghiêng mặt sang phải'),h('li',null,'Có kính (nếu hay đeo) hoặc ở chỗ ánh sáng khác (ca đêm / xưởng)')),
                h('small',null,'Mỗi lần: bấm Chụp khuôn mặt → Thêm ảnh vừa chụp làm mẫu phụ.')),
              h('div',{style:{display:'flex',gap:6,flexWrap:'wrap',marginTop:6}},
                h('button',{className:'bs attendance-face-add-sample',onClick:addFaceSample,disabled:!cap||faceSampleBusy||(tpl.samples||[]).length>=4},h('i',{className:'ti ti-user-plus'}),faceSampleBusy?' Đang lưu…':' Thêm ảnh vừa chụp làm mẫu phụ'),
                (tpl.samples||[]).length>0&&h('button',{className:'bdel attendance-face-clear-samples',onClick:clearFaceSamples,disabled:faceSampleBusy},'Xóa mẫu phụ')
              )
            )
          )
        ),
        h('div',{className:'attendance-config-column'},
          h('div',{className:'card',style:{marginBottom:'1rem'}},
            h('div',{className:'attendance-manager-title'},'Thiết lập 2 vùng chấm công'),
            h('div',{className:'attendance-zone-grid'},
              renderAttendanceZoneEditor('office'),renderAttendanceZoneEditor('production')
            ),
            h('div',{role:'status',style:{fontSize:13,margin:'10px 0',color:zoneDraftDirty||!sharedAttendanceZones?'#854F0B':'var(--pri)'}},zoneDraftDirty?'Vị trí đã thay đổi trên máy này, chưa lưu lên máy chủ.':sharedAttendanceZones?'Vị trí dùng chung đã được lưu'+(company.attendanceZones.updatedAt?' lúc '+company.attendanceZones.updatedAt:'')+'.':'Vị trí hiện tại chỉ lưu trên máy này. Cần lưu lên máy chủ để điện thoại nhân viên nhận được.'),
            zoneSaveError&&h('div',{role:'alert',style:{color:'#A32D2D',marginBottom:10}},zoneSaveError),
            h('button',{type:'button',className:'bp',disabled:zoneSaving||gpsBusy,onClick:publishAttendanceZones},zoneSaving?'Đang lưu vị trí…':'Lưu vị trí lên máy chủ'),
            gpsMsg&&h('div',{className:'attendance-gps-message','aria-live':'polite'},h('i',{className:'ti ti-map-pin'}),h('span',null,gpsMsg)),
            h('div',{className:'attendance-workshift-title'},'Ca làm việc theo 3 ca lớn'),
            h('div',{className:'attendance-workshift-grid'},workShifts.map(sh=>h('div',{className:'attendance-workshift-card',key:sh.id,style:{borderColor:sh.color,background:sh.color}},
              h('div',{className:'attendance-workshift-name',style:{color:sh.textColor}},sh.name),
              h('div',{className:'attendance-workshift-times'},
                h(F,{label:'Giờ vào'},h('input',{type:'time',value:sh.start,onChange:e=>updateWorkShift(sh.id,'start',e.target.value)})),
                h(F,{label:'Giờ ra'},h('input',{type:'time',value:sh.end,onChange:e=>updateWorkShift(sh.id,'end',e.target.value)}))
              ),
              h('div',{className:'attendance-workshift-range'},sh.start+' – '+sh.end+(timeToMin(sh.start)>=timeToMin(sh.end)?' • qua ngày hôm sau':''))
            ))),
            typeof setWorkSchedules==='function'&&h('div',{className:'attendance-shared-shifts'},sharedWorkShifts?h('span',null,h('i',{className:'ti ti-cloud-check'}),' Các ca đang dùng chung cho mọi máy (sửa ở đây là mọi máy cập nhật).'):h(React.Fragment,null,h('span',null,'Các ca hiện chỉ lưu trên máy này. '),h('button',{type:'button',className:'bp',onClick:publishWorkShifts},'Dùng các ca này cho mọi máy'))),
            h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:8}},'Hệ thống tự chọn vùng theo bộ phận của nhân viên khi chấm công.')
          ),
          isAdmin&&typeof ScfAttendanceReminderSettings==='function'&&h(ScfAttendanceReminderSettings,{currentUser}),
          h('div',{className:'card',style:{marginBottom:'1rem'}},
            h('div',{className:'attendance-manager-title'},'Lương giờ nhân viên'),
            h('div',{style:{fontSize:12,color:'var(--tx2)',marginBottom:10}},'Nhập lương theo giờ cho từng nhân viên. Dữ liệu tự lưu và dùng để tính tiền công trong Báo cáo chấm công.'),
            h('div',{className:'tw'},h('table',null,
              h('thead',null,h('tr',null,h('th',null,'Mã NV'),h('th',null,'Nhân viên'),h('th',null,'Bộ phận'),h('th',null,'Lương giờ (đ)'))),
              h('tbody',null,employees.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi')).map(employee=>h('tr',{key:employee.id},
                h('td',null,employee.id),h('td',null,h('b',null,employee.name)),h('td',null,employee.dept||'—'),
                h('td',null,h('input',{type:'number',min:0,step:1000,value:settings.hourlyRates?.[employee.id]||'',placeholder:'Ví dụ: 30000',onChange:e=>setSettings(prev=>({...prev,hourlyRates:{...(prev.hourlyRates||{}),[employee.id]:Math.max(0,Number(e.target.value)||0)}})),style:{minWidth:130}}))
              )))
            ))
          ),
          h('div',{className:'card'},
            h('div',{className:'attendance-manager-title'},'Gửi báo cáo Zalo'),
            h(F,{label:'Webhook Zalo/server trung gian'},h('input',{value:zaloWebhook,onChange:e=>setZaloWebhook(e.target.value),placeholder:'https://...'})),
            h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
              h('button',{onClick:copyZalo},h('i',{className:'ti ti-copy'}),' Sao chép tin nhắn'),
              h('button',{onClick:shareZalo},h('i',{className:'ti ti-share'}),' Chia sẻ'),
              h('button',{className:'bp',onClick:sendWebhook},h('i',{className:'ti ti-send'}),' Gửi webhook')
            )
          )
        )
      ),
      h('div',{className:'card attendance-face-register-card'},
        h('div',{className:'attendance-face-register-head'},
          h('div',null,
            h('div',{className:'attendance-manager-title'},'Danh sách khuôn mặt nhân viên'),
            h('div',{className:'attendance-report-note'},'Ảnh được lưu cùng mẫu nhận diện. Bấm vào ảnh nhỏ để xem rõ hơn.')
          ),
          h('span',{className:'badge',style:{background:'#EAF3DE',color:'#3B6D11'}},employees.filter(employee=>employee.faceTemplate?.image).length+'/'+employees.length+' đã có ảnh')
        ),
        faceDuplicates.size>0&&h('div',{className:'attendance-face-duplicate-banner',role:'alert'},h('i',{className:'ti ti-alert-triangle'}),' Có '+faceDuplicates.size+' nhân viên có mẫu khuôn mặt trùng nhau. Kiosk sẽ không nhận được những người này cho tới khi xóa mẫu đăng ký sai (nút Xóa ở cột cuối).'),
        h('div',{className:'tw attendance-face-register-table'},h('table',null,
          h('thead',null,h('tr',null,h('th',null,'Mã NV'),h('th',null,'Nhân viên'),h('th',null,'Bộ phận'),h('th',null,'Khuôn mặt đăng ký'),h('th',null,'Trạng thái'),h('th',null,'Cập nhật'),canDeleteFace&&h('th',null,'Xóa ảnh'))),
          h('tbody',null,employees.slice().sort((a,b)=>Number(!!b.faceTemplate?.image)-Number(!!a.faceTemplate?.image)||String(a.name||'').localeCompare(String(b.name||''),'vi')).map(employee=>{
            const face=employee.faceTemplate,image=face?.image||'',twins=faceDuplicates.get(String(employee.id))||[],legacy=!!face&&!(face.descriptor?.length>=128),sampleCount=Array.isArray(face?.samples)?face.samples.length:0;
            return h('tr',{key:employee.id},
              h('td',null,employee.id),
              h('td',null,h('b',null,employee.name||'—')),
              h('td',null,employee.dept||'—'),
              h('td',null,image
                ?h('button',{type:'button',className:'attendance-face-thumb-button',onClick:()=>setFaceViewer(employee),title:'Xem khuôn mặt đã đăng ký của '+employee.name,'aria-label':'Xem khuôn mặt đã đăng ký của '+employee.name},h('img',{src:image,alt:'Khuôn mặt '+employee.name}))
                :h('span',{className:'attendance-face-empty'},h('i',{className:'ti ti-user-question'}),' Chưa có ảnh')),
              h('td',null,h('span',{className:'badge',style:{background:face?'#EAF3DE':'#FAEEDA',color:face?'#3B6D11':'#854F0B'}},face?(image?'Đã đăng ký':'Có mẫu, thiếu ảnh'):'Chưa đăng ký'),
                twins.length>0&&h('div',{className:'attendance-face-warning'},h('i',{className:'ti ti-alert-triangle'}),' Trùng khuôn mặt với: '+twins.map(item=>(item.employee.name||item.employee.id)+' ('+item.employee.id+')').join(', ')+'. Kiosk không phân biệt được; hãy xóa mẫu sai.'),
                legacy&&h('div',{className:'attendance-face-warning'},h('i',{className:'ti ti-alert-triangle'}),' Mẫu cũ chưa có dữ liệu AI, kiosk không nhận được. Hãy đăng ký lại.')),
              h('td',null,h('div',{style:{fontSize:12}},face?.updatedAt||'—'),sampleCount>0&&h('div',{style:{fontSize:11,color:'#3B6D11',marginTop:3}},'+'+sampleCount+' mẫu phụ'),face&&!legacy&&sampleCount<2&&h('div',{className:'attendance-face-need-samples'},'Nên thêm mẫu phụ ('+sampleCount+'/2)'),face?.selfRegistered&&h('div',{style:{fontSize:11,color:'var(--tx2)',marginTop:3}},'Nhân viên tự đăng ký')),
              canDeleteFace&&h('td',null,face?h('button',{type:'button',className:'bdel attendance-face-delete','data-scf-action':'delete',disabled:!!faceDeleting,onClick:()=>deleteFace(employee),title:'Xóa ảnh khuôn mặt đăng ký của '+employee.name,'aria-label':'Xóa ảnh khuôn mặt đăng ký của '+employee.name},h('i',{className:'ti ti-trash'}),faceDeleting===String(employee.id)?' Đang xóa…':' Xóa'):'—')
            );
          }))
        )),
        faceViewer&&h(Modal,{title:'Khuôn mặt đã đăng ký · '+faceViewer.name,onClose:()=>setFaceViewer(null)},
          h('div',{className:'attendance-face-viewer'},
            h('img',{src:faceViewer.faceTemplate?.image,alt:'Khuôn mặt '+faceViewer.name}),
            h('div',null,h('b',null,faceViewer.id+' · '+faceViewer.name),h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:4}},(faceViewer.dept||'')+(faceViewer.faceTemplate?.updatedAt?' · Cập nhật '+faceViewer.faceTemplate.updatedAt:'')))
            ,canDeleteFace&&faceViewer.faceTemplate&&h('button',{type:'button',className:'bdel attendance-face-delete','data-scf-action':'delete',disabled:!!faceDeleting,onClick:()=>deleteFace(faceViewer)},h('i',{className:'ti ti-trash'}),faceDeleting?' Đang xóa…':' Xóa ảnh khuôn mặt đăng ký')
          )
        )
      )
    );
  }
  if(!canManage){
    const ownTimes=myToday.filter(r=>r.status==='valid');
    return h('div',{className:'attendance-employee-simple'},
      h('div',{className:'attendance-employee-camera'},
        !tpl&&h('div',{style:{marginBottom:10,padding:'9px 11px',border:'1px solid #F0CF7A',borderRadius:8,background:'#FFF8E1',color:'#6D4B00',fontSize:12,lineHeight:1.45}},h('b',null,'Đăng ký lần đầu: '),'Ảnh đầu tiên sẽ được lưu làm khuôn mặt mẫu sau khi GPS xác nhận bạn đang ở đúng vùng chấm công. Từ lần sau hệ thống chỉ chấp nhận khuôn mặt này.'),
        h(CameraBox,{preview,setPreview,template:tpl,onCapture:handleFaceCapture,autoOpenSignal:cameraAutoOpenSignal,simple:true,personName:emp?.name||''})
      ),
      h('div',{style:{fontSize:12,color:'var(--tx2)',padding:'8px 2px'}},'Vùng áp dụng: '+activeAttendanceZone.name+' · '+employeeDepartmentLabel(emp)),
      punchBusy&&h('div',{className:'attendance-employee-working'},h('i',{className:'ti ti-loader-2 spin'}),' Đang xác nhận khuôn mặt và GPS...'),
      punchShareCard(),
      h('div',{className:'attendance-employee-times'},
        ownTimes.length?ownTimes.map(r=>h('div',{className:'attendance-time-card',key:r.id},
          h('i',{className:'ti '+(r.type==='in'?'ti-login-2':'ti-logout-2')}),
          h('div',null,
            h('b',null,r.type==='in'?'Vào ca':'Ra ca'),
            h('span',null,vnDateFromISO(r.date)+' • '+shortTime(r.time)+(r.workShiftName?' • '+r.workShiftName:''))
          )
        )):h('div',{className:'attendance-no-time'},'Hôm nay chưa có giờ vào ca.')
      ),
      renderMySchedule(),
      renderReminderOptIn(),
      renderRequests('mine')
    );
  }
  const punchEmployees=isAdmin?employees:managerEmployees;
  const selectedTimes=myToday.filter(r=>r.status==='valid');
  return h('div',{className:'attendance-employee-simple attendance-managed-punch'},
    h('div',{className:'ptitle'},h('i',{className:'ti ti-face-id'}),'Chấm công'),
    h('div',{className:'attendance-employee-camera'},
      h(F,{label:'Chọn nhân viên chấm công'},h('select',{value:empId,onChange:e=>{setEmpId(e.target.value);setPreview('');setCap(null);setPunchPending(false);setLastPunchShare(null);}},
        h('option',{value:''},'— Chọn nhân viên —'),
        punchEmployees.map(e=>h('option',{key:e.id,value:e.id},e.id+' - '+e.name))
      )),
      empId
        ?h(CameraBox,{preview,setPreview,template:tpl,onCapture:handleFaceCapture,autoOpenSignal:cameraAutoOpenSignal,simple:true,personName:emp?.name||''})
        :h('div',{className:'attendance-manager-placeholder'},'Chọn nhân viên để chấm công.')
    ),
    empId&&h('div',{style:{fontSize:12,color:'var(--tx2)',padding:'8px 2px'}},'Vùng áp dụng: '+activeAttendanceZone.name+' · '+employeeDepartmentLabel(emp)),
    punchBusy&&h('div',{className:'attendance-employee-working'},h('i',{className:'ti ti-loader-2 spin'}),' Đang xác nhận khuôn mặt và GPS...'),
    punchShareCard(),
    empId&&h('div',{className:'attendance-employee-times'},
      selectedTimes.length?selectedTimes.map(r=>h('div',{className:'attendance-time-card',key:r.id},
        h('i',{className:'ti '+(r.type==='in'?'ti-login-2':'ti-logout-2')}),
        h('div',null,h('b',null,(r.type==='in'?'Vào ca':'Ra ca')+' • '+emp.name),h('span',null,vnDateFromISO(r.date)+' • '+shortTime(r.time)+(r.workShiftName?' • '+r.workShiftName:'')))
      )):h('div',{className:'attendance-no-time'},'Hôm nay nhân viên này chưa có giờ vào ca.')
    ),
    !isAdmin&&renderMySchedule(),
    !isAdmin&&renderReminderOptIn(),
    !isAdmin&&renderRequests('mine')
  );
  /* Mã giao diện cũ bên dưới được giữ tạm để tương thích, nhưng không còn được hiển thị. */
  if(isManager){
    const pendingRows=attendance.filter(r=>managerEmployeeIds.has(r.empId)&&r.status!=='valid').sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
    return h('div',{className:'attendance-manager-page'},
      h('div',{className:'attendance-manager-simple'},
        h('div',{className:'card'},
          h(F,{label:'Chọn nhân viên'},h('select',{value:empId,onChange:e=>{setEmpId(e.target.value);setPreview('');setCap(null);setPunchPending(false);}},
            h('option',{value:''},'— Chọn nhân viên —'),
            managerEmployees.map(e=>h('option',{key:e.id,value:e.id},e.id+' - '+e.name))
          )),
          empId
            ?h(CameraBox,{preview,setPreview,template:tpl,onCapture:handleFaceCapture,autoOpenSignal:cameraAutoOpenSignal,simple:true,personName:emp?.name||''})
            :h('div',{className:'attendance-manager-placeholder'},'Chọn nhân viên để chấm công.')
        ),
        h('div',null,
          punchBusy&&h('div',{className:'attendance-employee-working',style:{marginBottom:12}},h('i',{className:'ti ti-loader-2 spin'}),' Đang xác nhận khuôn mặt và GPS...'),
          h('div',{className:'card'},
            h('div',{className:'attendance-manager-title'},'Bản ghi cần duyệt'),
            pendingRows.length?h('div',{className:'attendance-manager-approvals'},pendingRows.map(r=>h('div',{className:'attendance-approval-row',key:r.id},
              h('div',null,h('b',null,r.empName||r.empId),h('span',null,vnDateFromISO(r.date)+' • '+shortTime(r.time)+' • '+(r.type==='in'?'Vào ca':'Ra ca'))),
              h('button',{className:'bp',onClick:()=>approveAttendanceRecord(r.id)},h('i',{className:'ti ti-check'}),'Duyệt')
            ))):h('div',{className:'attendance-no-time'},'Không có bản ghi nào cần duyệt.')
          )
        )
      ),
      renderAttendanceHistory(true),
      renderMonthlyReport()
    );
  }
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-face-id',style:{fontSize:20}}),'Chấm công khuôn mặt + GPS'),
    h('div',{className:'mobile-only att-mobile-toolbar'},
      h('button',{className:showQuickPunch?'bp':'',onClick:()=>{setQuickPunchMode(v=>!v);setMobileInfoOpen(false);}},
        h('i',{className:'ti '+(showQuickPunch?'ti-layout-dashboard-filled':'ti-layout-dashboard'),style:{fontSize:14}}),
        showQuickPunch?'Đang ở chấm công nhanh':'Bật chấm công nhanh'
      ),
      h('button',{onClick:()=>setMobileInfoOpen(v=>!v)},
        h('i',{className:'ti '+(mobileInfoOpen?'ti-chevron-up':'ti-chevron-down'),style:{fontSize:14}}),
        mobileInfoOpen?'Ẩn chi tiết':'Mở chi tiết'
      )
    ),
    !showQuickPunch&&h('div',{className:'att-stat'},
      [['Vào ca',stat.in,'ti-login-2'],['Ra ca',stat.out,'ti-logout-2'],['Hợp lệ',stat.valid,'ti-circle-check'],['Cần duyệt',stat.review,'ti-alert-triangle'],['Đi muộn',stat.late,'ti-clock-exclamation'],['Về sớm',stat.early,'ti-clock-down']].map(x=>h('div',{className:'sc',key:x[0]},
        h('div',{className:'att-stat-label'},h('i',{className:'ti '+x[2],style:{fontSize:14,marginRight:4}}),x[0]),
        h('div',{className:'att-stat-value'},x[1])
      ))
    ),
    h('div',{className:'att-grid',style:showQuickPunch?{gridTemplateColumns:'1fr'}:null},
      h('div',{className:'card'},
        canManage&&h(F,{label:'Nhân viên chấm công'},h('select',{value:empId,onChange:e=>{setEmpId(e.target.value);setPreview('');setCap(null);setMobileInfoOpen(false);}},h('option',{value:''},'-- Chọn nhân viên --'),employees.map(e=>h('option',{key:e.id,value:e.id},e.id+' - '+e.name)))),
        h(CameraBox,{preview,setPreview,template:tpl,setTemplate:clearFaceTemplate,onCapture:handleFaceCapture,autoOpenSignal:cameraAutoOpenSignal}),
        h('div',{className:'sc',style:{marginTop:10}},
          h('div',{className:'att-panel-head'},
            h('div',null,h('div',{style:{fontWeight:600}},emp.name),h('div',{style:{fontSize:12,color:'var(--tx2)'}},emp.id+' • '+(emp.dept||''))),
            h('span',{className:'badge',style:{background:tpl?'#EAF3DE':'#FAEEDA',color:tpl?'#3B6D11':'#854F0B'}},tpl?'Đã có mẫu mặt':'Chưa có mẫu')
          ),
        h('div',{className:'att-helper-text'},'Điểm khớp '+(faceMatch.method==='ai'?'AI':'mẫu cũ')+': ',h('b',{style:{color:faceOk?'#2d6a4f':'#A32D2D'}},cap&&tpl?score+'%':'—'),' • Lần tiếp theo: ',h('b',null,nextType==='in'?'Vào ca':'Ra ca')),
        tpl&&!tpl.descriptor&&h('div',{className:'att-helper-text',style:{color:'#854F0B'}},'Mẫu mặt này được tạo bằng cách cũ. Nên bấm Đăng ký lại để chuyển sang nhận diện AI.')
        ),
        h('div',{className:'att-status-row'},
          h('span',{className:'badge',style:faceStateStyle},faceState),
          h('span',{className:'badge',style:gpsStateStyle},gpsState),
          h('span',{className:'badge',style:readyStyle},readyLabel)
        ),
        h('div',{className:'att-detail-text',style:{color:readyPunch?'#0F6E56':'#854F0B'}},readyDetail),
        h('div',{className:'att-action-row'},
          h('button',{onClick:()=>getGps('attendance'),disabled:gpsBusy},h('i',{className:'ti '+(gpsBusy?'ti-loader-2 spin':'ti-map-pin'),style:{fontSize:14}}),gpsBusy?'Đang lấy GPS...':'Lấy GPS'),
          h('button',{onClick:saveTemplate,disabled:needEmp()},h('i',{className:'ti ti-id',style:{fontSize:14}}),'Lưu mặt mẫu'),
          h('button',{className:'bp',onClick:handlePunchClick,disabled:needEmp()||punchBusy},
            h('i',{className:'ti '+(punchBusy?'ti-loader-2 spin':(nextType==='in'?'ti-login-2':'ti-logout-2')),style:{fontSize:15}}),
            punchBusy?'Đang chấm công...':(nextType==='in'?'Vào ca':'Ra ca')
          )
        ),
        h('button',{className:'att-mobile-toggle',onClick:()=>setMobileInfoOpen(v=>!v)},
          h('i',{className:'ti '+(mobileInfoOpen?'ti-chevron-up':'ti-chevron-down'),style:{fontSize:14}}),
          mobileInfoOpen?'Ẩn chi tiết GPS và hướng dẫn':'Xem chi tiết GPS và hướng dẫn'
        ),
        h('div',{className:'att-mobile-extra'+(mobileInfoOpen?' open':'')},
          h('div',{className:'att-gps-text'},gpsMsg),
          h('div',{className:'att-helper-text'},'Bấm ',h('b',null,nextType==='in'?'Vào ca':'Ra ca'),' là app tự mở camera. Chụp xong, nếu mặt và GPS hợp lệ thì mới lưu giờ vào ca.'),
          h('div',{className:'sc att-gps-text',style:{marginTop:10}},
            h('div',null,h('span',{className:'att-dot '+(pos?(gs.ok?'ok':'bad'):'warn')}),' GPS: ',pos?(gs.label+' • '+gs.distance+'m • sai số '+pos.acc+'m'):'Chưa lấy vị trí'),
            h('div',null,'Vùng áp dụng: ',h('b',null,activeAttendanceZone.name),' • ',activeAttendanceZone.description),
            h('div',null,'Tọa độ: ',activeAttendanceZone.lat,', ',activeAttendanceZone.lon,' • Bán kính ',activeAttendanceZone.radius,'m'),
            h('div',null,'Ca chuẩn: ',settings.start,' - ',settings.end)
          )
        ),
        h('div',{className:'mobile-only att-punch-sticky'},
          h('button',{className:'bp',onClick:handlePunchClick,disabled:needEmp()||punchBusy},
            h('i',{className:'ti '+(punchBusy?'ti-loader-2 spin':(nextType==='in'?'ti-login-2':'ti-logout-2')),style:{fontSize:15}}),
            punchBusy?'Đang chấm công...':(nextType==='in'?'Vào ca ngay':'Ra ca ngay')
          )
        )
      ),
      !showQuickPunch&&h('div',null,
        canManage&&h('div',{className:'card',style:{marginBottom:'1rem'}},
          h('div',{style:{fontWeight:600,marginBottom:10,color:'var(--pri3)'}},'Thiết lập 2 vùng chấm công'),
          h('div',{className:'attendance-zone-grid'},renderAttendanceZoneEditor('office'),renderAttendanceZoneEditor('production')),
          gpsMsg&&h('div',{className:'attendance-gps-message','aria-live':'polite'},h('i',{className:'ti ti-map-pin'}),h('span',null,gpsMsg)),
          h('div',{className:'g4'},
            h(F,{label:'Giờ vào chuẩn'},h('input',{type:'time',value:settings.start||'',onChange:e=>setSettings({...settings,start:e.target.value})})),
            h(F,{label:'Giờ ra chuẩn'},h('input',{type:'time',value:settings.end||'',onChange:e=>setSettings({...settings,end:e.target.value})})),
            h(F,{label:'Ca chuẩn'},h('input',{value:(settings.start||'--:--')+' - '+(settings.end||'--:--'),readOnly:true}))
          ),
          h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Vùng được chọn tự động theo bộ phận nhân viên.')
        ),
        canManage&&h('div',{className:'card',style:{marginBottom:'1rem'}},
          h('div',{style:{fontWeight:600,marginBottom:10,color:'var(--pri3)'}},'Gửi báo cáo Zalo'),
          h(F,{label:'Webhook Zalo/server trung gian'},h('input',{value:zaloWebhook,onChange:e=>setZaloWebhook(e.target.value),placeholder:'https://...'})),
          h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
            h('button',{onClick:copyZalo},h('i',{className:'ti ti-copy',style:{fontSize:14}}),'Sao chép tin nhắn'),
            h('button',{onClick:shareZalo},h('i',{className:'ti ti-share',style:{fontSize:14}}),'Chia sẻ'),
            h('button',{className:'bp',onClick:sendWebhook},h('i',{className:'ti ti-send',style:{fontSize:14}}),'Gửi webhook')
          ),
          h('div',{style:{fontSize:12,color:'var(--tx2)',marginTop:8}},'Zalo không cho web tĩnh gửi trực tiếp vào nhóm nếu không có API/token. Dùng sao chép/chia sẻ, hoặc cấu hình webhook qua server riêng.')
        ),
        renderAttendanceHistory(true),
        renderMonthlyReport()
      )
    )
  );
}

function MoneyRequestForm({title,record,employees,currentUser,type,onSave,onClose}) {
  const canManage=currentUser.role==='admin'||currentUser.role==='manager';
  const[f,sf]=useState(record?{...record}:{empId:canManage?'':currentUser.id,date:isoDate(),amount:0,kind:type==='bonus'?'bonus':'advance',reason:'',note:''});
  const emp=employees.find(e=>e.id===f.empId)||currentUser;
  const submit=()=>{if(!f.empId){window.showToast('Chọn nhân viên.','warn');return;}if(!f.date){window.showToast('Chọn ngày phiếu.','warn');return;}if(numFmt(f.amount)<=0){window.showToast('Nhập số tiền.','warn');return;}if(!f.reason){window.showToast('Nhập nội dung phiếu.','warn');return;}onSave({...f,amount:numFmt(f.amount),empName:emp.name,dept:emp.dept||'',status:f.status||'pending',createdBy:record?.createdBy||currentUser.name,createdAt:record?.createdAt||fmtDT(),updatedBy:currentUser.name,updatedAt:fmtDT()});};
  return h(Modal,{title,onClose},
    canManage&&h(F,{label:'Nhân viên'},h('select',{value:f.empId,onChange:e=>sf(p=>({...p,empId:e.target.value}))},h('option',{value:''},'-- Chọn nhân viên --'),employees.map(e=>h('option',{key:e.id,value:e.id},e.id+' - '+e.name)))),
    h('div',{className:'g2'},
      h(F,{label:'Ngày'},h('input',{type:'date',value:f.date,onChange:e=>sf(p=>({...p,date:e.target.value}))})),
      h(F,{label:'Số tiền'},h('input',{value:f.amount,onChange:e=>sf(p=>({...p,amount:e.target.value})),placeholder:'0'}))
    ),
    type==='bonus'&&h(F,{label:'Loại'},h('select',{value:f.kind,onChange:e=>sf(p=>({...p,kind:e.target.value}))},h('option',{value:'bonus'},'Thưởng'),h('option',{value:'penalty'},'Phạt'))),
    h(F,{label:type==='advance'?'Lý do ứng lương':'Nội dung'},h('textarea',{rows:3,value:f.reason,onChange:e=>sf(p=>({...p,reason:e.target.value}))})),
    h(F,{label:'Ghi chú'},h('input',{value:f.note||'',onChange:e=>sf(p=>({...p,note:e.target.value}))})),
    h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:submit},'Lưu'))
  );
}

function MoneyReviewModal({record,currentUser,isAdvance,onSave,onClose}){
  const[f,sf]=useState({status:record.status==='rejected'?'rejected':'approved',approvedAmount:record.approvedAmount??record.amount??0,reviewNote:record.reviewNote||''});
  const s=(k,v)=>sf(p=>({...p,[k]:v}));
  const submit=()=>{
    if(f.status==='approved'){
      if(numFmt(f.approvedAmount)<=0){window.showToast('Nhập số tiền duyệt.','warn');return;}
      if(numFmt(f.approvedAmount)>numFmt(record.amount||0)&&!confirm('Số tiền duyệt đang lớn hơn số tiền đề nghị. Vẫn tiếp tục?'))return;
    }
    if(f.status==='rejected'&&!f.reviewNote){window.showToast('Nhập lý do từ chối.','warn');return;}
    onSave({...record,status:f.status,approvedAmount:f.status==='approved'?numFmt(f.approvedAmount):0,reviewNote:f.reviewNote||'',approvedBy:currentUser.name,approvedAt:fmtDT(),updatedBy:currentUser.name,updatedAt:fmtDT()});
  };
  return h(Modal,{title:(isAdvance?'Duyệt ứng lương':'Duyệt thưởng phạt')+' - '+(record.empName||''),onClose},
    h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'10px 12px',fontSize:13,marginBottom:10,lineHeight:1.6}},
      h('div',null,h('b',null,record.empName||'—'),' · ',vnDateFromISO(record.date||''),' · ',record.dept||''),
      h('div',{style:{marginTop:4,color:'var(--tx2)'}},'Đề nghị: '+moneyFmt(record.amount||0)+(isAdvance?'':' · '+(record.kind==='penalty'?'Phiếu phạt':'Phiếu thưởng'))),
      h('div',{style:{marginTop:4,color:'var(--tx2)'}},record.reason||'—')
    ),
    h(F,{label:'Kết quả duyệt'},h('select',{value:f.status,onChange:e=>s('status',e.target.value)},
      h('option',{value:'approved'},'Duyệt'),
      h('option',{value:'rejected'},'Từ chối')
    )),
    f.status==='approved'&&h(F,{label:'Số tiền duyệt'},h(NumInput,{value:f.approvedAmount,onChange:v=>s('approvedAmount',v),placeholder:'0'})),
    h(F,{label:f.status==='approved'?'Ghi chú duyệt':'Lý do từ chối'},h('textarea',{rows:3,value:f.reviewNote,onChange:e=>s('reviewNote',e.target.value),placeholder:f.status==='approved'?'Ghi chú nếu duyệt khác số tiền đề nghị...':'Nêu rõ lý do từ chối...'})),
    h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:submit},'Xác nhận'))
  );
}

function MoneyTab({mode,records,setRecords,employees,currentUser}) {
  const canManage=currentUser.role==='admin'||currentUser.role==='manager';
  const[modal,setModal]=useState(false);const[edit,setEdit]=useState(null);const[review,setReview]=useState(null);const[q,setQ]=useState('');const[month,setMonth]=useState(isoDate().slice(0,7));const[statusFilter,setStatusFilter]=useState('all');const[deptFilter,setDeptFilter]=useState('all');const[empFilter,setEmpFilter]=useState('all');
  const isAdvance=mode==='advance';
  const title=isAdvance?'Ứng lương':'Thưởng phạt';
  const fmtMoneyValue=v=>Number(v||0).toLocaleString('vi-VN')+'đ';
  const baseRows=records.filter(r=>canManage||r.empId===currentUser.id);
  const deptOptions=[...new Set(baseRows.map(r=>r.dept).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  const empOptions=[...new Map(baseRows.filter(r=>deptFilter==='all'||r.dept===deptFilter).map(r=>[r.empId,{id:r.empId,name:r.empName||r.empId}])).values()];
  const matchesSearch=r=>!q||[r.empName,r.empId,r.reason,r.status,r.kind,r.reviewNote,r.note].some(x=>(x||'').toLowerCase().includes(q.toLowerCase()));
  const scopedRows=baseRows.filter(r=>(!month||String(r.date||'').startsWith(month))&&(deptFilter==='all'||r.dept===deptFilter)&&(empFilter==='all'||r.empId===empFilter)&&matchesSearch(r));
  const rows=scopedRows.filter(r=>statusFilter==='all'||r.status===statusFilter);
  const save=d=>{if(edit)setRecords(p=>p.map(x=>x.id===edit.id?{...x,...d}:x));else setRecords(p=>[{...d,id:(isAdvance?'UL':'TP')+uid()},...p]);setModal(false);setEdit(null);};
  const reviewSave=d=>{setRecords(p=>p.map(x=>x.id===d.id?{...x,...d}:x));setReview(null);};
  const amountSign=r=>r.kind==='penalty'?-1:1;
  const approvedNet=rows.filter(r=>r.status==='approved').reduce((s,r)=>s+(amountSign(r)*numFmt(r.approvedAmount??r.amount)),0);
  const pendingNet=rows.filter(r=>r.status==='pending').reduce((s,r)=>s+(amountSign(r)*numFmt(r.amount)),0);
  const exportCols=[['date','Ngày'],['empId','Mã NV'],['empName','Nhân viên'],['dept','Bộ phận'],['kind','Loại'],['amount','Số tiền đề nghị'],['approvedAmount','Số tiền duyệt'],['reason','Nội dung'],['status','Trạng thái'],['reviewNote','Ghi chú duyệt'],['approvedBy','Người duyệt']];
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti '+(isAdvance?'ti-cash-banknote':'ti-scale'),style:{fontSize:20}}),title),
    h('div',{className:'att-stat'},
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Số phiếu'),h('div',{style:{fontSize:24,fontWeight:650,color:'var(--pri3)'}},rows.length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Chờ duyệt'),h('div',{style:{fontSize:24,fontWeight:650,color:'#854F0B'}},rows.filter(r=>r.status==='pending').length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Đã duyệt'),h('div',{style:{fontSize:24,fontWeight:650,color:'#2d6a4f'}},rows.filter(r=>r.status==='approved').length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Từ chối'),h('div',{style:{fontSize:24,fontWeight:650,color:'#A32D2D'}},rows.filter(r=>r.status==='rejected').length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Giá trị duyệt'),h('div',{style:{fontSize:24,fontWeight:650,color:approvedNet<0?'#A32D2D':'var(--pri3)'}},fmtMoneyValue(Math.abs(approvedNet)))),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Đang chờ'),h('div',{style:{fontSize:24,fontWeight:650,color:pendingNet<0?'#A32D2D':'#854F0B'}},fmtMoneyValue(Math.abs(pendingNet)))),
    ),
    h('div',{className:'card'},
      h('div',{style:{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap',marginBottom:10}},
        h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
          h(SearchBar,{value:q,onChange:setQ,placeholder:'Tìm phiếu...'}),
          h('input',{type:'month',value:month,onChange:e=>setMonth(e.target.value),style:{width:145}}),
          canManage&&h('select',{value:statusFilter,onChange:e=>setStatusFilter(e.target.value),style:{minWidth:130}},
            h('option',{value:'all'},'Tất cả trạng thái'),
            h('option',{value:'pending'},'Chờ duyệt'),
            h('option',{value:'approved'},'Đã duyệt'),
            h('option',{value:'rejected'},'Từ chối')
          ),
          canManage&&h('select',{value:deptFilter,onChange:e=>{setDeptFilter(e.target.value);setEmpFilter('all');},style:{minWidth:150}},
            h('option',{value:'all'},'Tất cả bộ phận'),
            deptOptions.map(d=>h('option',{key:d,value:d},d))
          ),
          canManage&&h('select',{value:empFilter,onChange:e=>setEmpFilter(e.target.value),style:{minWidth:170}},
            h('option',{value:'all'},deptFilter==='all'?'Tất cả nhân viên':'Nhân viên trong bộ phận'),
            empOptions.map(e=>h('option',{key:e.id,value:e.id},e.name+' ('+e.id+')'))
          )
        ),
        h('div',{style:{display:'flex',gap:6}},h(ExportBtn,{onClick:()=>xlsxExport(rows,exportCols,title.replace(/\s+/g,'_'))}),h(AddBtn,{onClick:()=>{setEdit(null);setModal(true);},label:isAdvance?'Tạo phiếu ứng':'Tạo thưởng/phạt'}))
      ),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Ngày','Nhân viên','Loại','Đề nghị','Duyệt','Nội dung','Trạng thái',''].map(c=>h('th',{key:c},c)))),
        h('tbody',null,rows.length?rows.map(r=>h('tr',{key:r.id},
          h('td',null,vnDateFromISO(r.date)),h('td',null,h('div',{style:{fontWeight:500}},r.empName),h('div',{style:{fontSize:11,color:'var(--tx2)'}},r.empId+' • '+(r.dept||''))),
          h('td',null,isAdvance?'Ứng lương':(r.kind==='penalty'?'Phạt':'Thưởng')),
          h('td',null,h('span',{style:{fontWeight:650,color:r.kind==='penalty'?'#A32D2D':'var(--pri3)'}},fmtMoneyValue(r.amount||0)),r.note&&h('div',{style:{fontSize:11,color:'var(--tx2)',maxWidth:220}},r.note)),
          h('td',null,r.status==='approved'?h('span',{style:{fontWeight:650,color:r.kind==='penalty'?'#A32D2D':'var(--pri3)'}},fmtMoneyValue(r.approvedAmount??r.amount)):h('span',{style:{fontSize:12,color:'var(--tx2)'}},'—')),
          h('td',null,h('div',null,r.reason||'—'),r.reviewNote&&h('div',{style:{fontSize:11,color:r.status==='rejected'?'#A32D2D':'#185FA5',maxWidth:220,marginTop:3}},'QL: '+r.reviewNote)),
          h('td',null,h('span',{className:'badge',style:{background:r.status==='approved'?'#EAF3DE':r.status==='rejected'?'#FCEBEB':'#FAEEDA',color:r.status==='approved'?'#3B6D11':r.status==='rejected'?'#A32D2D':'#854F0B'}},r.status==='approved'?'Đã duyệt':r.status==='rejected'?'Từ chối':'Chờ duyệt')),
          h('td',null,h('div',{style:{display:'flex',gap:4}},
            canManage&&r.status==='pending'&&h('button',{style:{fontSize:11,padding:'4px 8px'},onClick:()=>setReview({...r,status:'approved'})},'Duyệt'),
            canManage&&r.status==='pending'&&h('button',{style:{fontSize:11,padding:'4px 8px',color:'#A32D2D',borderColor:'#F7C1C1'},onClick:()=>setReview({...r,status:'rejected'})},'Từ chối'),
            h('button',{className:'bi',onClick:()=>{setEdit(r);setModal(true);}},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
            canManage&&h('button',{className:'bdel',onClick:()=>window.scfConfirm('Bạn có chắc muốn xóa phiếu này?','Xóa phiếu',true).then(ok=>{if(ok){setRecords(p=>p.filter(x=>x.id!==r.id));window.showToast('Đã xóa phiếu','success');}})},'Xóa')
          ))
        )):h('tr',null,h('td',{colSpan:7,className:'empty-st'},'Chưa có dữ liệu.')))
      )),
      modal&&h(MoneyRequestForm,{title:(edit?'Sửa ':'Thêm ')+title.toLowerCase(),record:edit,employees,currentUser,type:isAdvance?'advance':'bonus',onSave:save,onClose:()=>{setModal(false);setEdit(null);}}),
      review&&h(MoneyReviewModal,{record:review,currentUser,isAdvance,onSave:reviewSave,onClose:()=>setReview(null)})
    )
  );
}

function EmployeeErrorForm({record,employees,currentUser,onSave,onClose}){
  const[f,sf]=useState(record?{...record}:{date:isoDate(),empId:'',error:'',damage:0});
  const staff=(employees||[]).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi'));
  const submit=()=>{
    const emp=staff.find(e=>String(e.id)===String(f.empId));
    if(!emp){window.showToast('Chọn nhân viên.','warn');return;}
    if(!f.date){window.showToast('Chọn ngày ghi nhận lỗi.','warn');return;}
    if(!String(f.error||'').trim()){window.showToast('Nhập nội dung lỗi.','warn');return;}
    const damage=Math.max(0,numFmt(f.damage));
    onSave({...f,date:f.date,empId:emp.id,empName:emp.name||emp.id,dept:emp.dept||'',error:String(f.error).trim(),damage,
      createdBy:record?.createdBy||currentUser.name,createdAt:record?.createdAt||fmtDT(),updatedBy:currentUser.name,updatedAt:fmtDT()});
  };
  return h(Modal,{title:record?'Sửa lỗi nhân viên':'Ghi lỗi nhân viên',onClose},
    h('div',{className:'g2'},
      h(F,{label:'Ngày'},h('input',{type:'date',value:f.date||'',onChange:e=>sf(p=>({...p,date:e.target.value}))})),
      h(F,{label:'Tên nhân viên'},h('select',{value:f.empId||'',onChange:e=>sf(p=>({...p,empId:e.target.value}))},
        h('option',{value:''},'— Chọn nhân viên —'),
        staff.map(e=>h('option',{key:e.id,value:e.id},(e.name||e.id)+(e.dept?' · '+e.dept:'')))
      ))
    ),
    h(F,{label:'Lỗi'},h('textarea',{rows:4,value:f.error||'',onChange:e=>sf(p=>({...p,error:e.target.value})),placeholder:'Mô tả rõ lỗi của nhân viên...'})),
    h(F,{label:'Thiệt hại (đ)'},h(NumInput,{value:f.damage||'',onChange:v=>sf(p=>({...p,damage:v})),placeholder:'0'})),
    h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:submit},'Lưu'))
  );
}

function EmployeeErrorsTab({records,setRecords,employees,currentUser}){
  const[modal,setModal]=useState(false);const[edit,setEdit]=useState(null);const[q,setQ]=useState('');const[month,setMonth]=useState(isoDate().slice(0,7));const[empFilter,setEmpFilter]=useState('all');
  const employeeOptions=(employees||[]).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi'));
  const rows=(records||[]).filter(r=>(!month||String(r.date||'').startsWith(month))&&(empFilter==='all'||String(r.empId)===String(empFilter))&&(!q||[r.empName,r.empId,r.error,r.updatedBy].some(v=>String(v||'').toLowerCase().includes(q.toLowerCase())))).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
  const totalDamage=rows.reduce((sum,r)=>sum+Math.max(0,numFmt(r.damage)),0);
  const money=v=>Number(v||0).toLocaleString('vi-VN')+'đ';
  const save=data=>{
    if(edit)setRecords(prev=>(prev||[]).map(row=>row.id===edit.id?{...row,...data}:row));
    else setRecords(prev=>[{...data,id:'LNV'+uid()},...(prev||[])]);
    setModal(false);setEdit(null);window.showToast(edit?'Đã cập nhật lỗi nhân viên.':'Đã ghi lỗi nhân viên.','success');
  };
  const remove=async row=>{
    const ok=await window.scfConfirm('Xóa nội dung lỗi của '+(row.empName||'nhân viên')+'?','Xóa lỗi nhân viên',true);
    if(!ok)return;
    setRecords(prev=>(prev||[]).filter(item=>item.id!==row.id));window.showToast('Đã xóa nội dung lỗi.','success');
  };
  const exportCols=[['date','Ngày'],['empId','Mã NV'],['empName','Tên nhân viên'],['dept','Bộ phận'],['error','Lỗi'],['damage','Thiệt hại'],['updatedBy','Người cập nhật'],['updatedAt','Thời gian cập nhật']];
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-alert-triangle',style:{fontSize:20}}),'Ghi lỗi nhân viên'),
    h('div',{className:'att-stat'},
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Số lỗi'),h('div',{style:{fontSize:24,fontWeight:650,color:'var(--pri3)'}},rows.length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Tổng thiệt hại'),h('div',{style:{fontSize:24,fontWeight:650,color:totalDamage?'#A32D2D':'var(--pri3)'}},money(totalDamage)))
    ),
    h('div',{className:'card'},
      h('div',{style:{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap',marginBottom:10}},
        h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
          h(SearchBar,{value:q,onChange:setQ,placeholder:'Tìm nhân viên, lỗi...'}),
          h('input',{type:'month',value:month,onChange:e=>setMonth(e.target.value),style:{width:145}}),
          h('select',{value:empFilter,onChange:e=>setEmpFilter(e.target.value),style:{minWidth:190}},
            h('option',{value:'all'},'Tất cả nhân viên'),employeeOptions.map(e=>h('option',{key:e.id,value:e.id},e.name||e.id))
          )
        ),
        h('div',{style:{display:'flex',gap:6}},
          h(ExportBtn,{onClick:()=>xlsxExport(rows,exportCols,'Loi_nhan_vien')}),
          h(AddBtn,{onClick:()=>{setEdit(null);setModal(true);},label:'Ghi lỗi'})
        )
      ),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Ngày','Tên nhân viên','Lỗi','Thiệt hại','Người cập nhật',''].map(c=>h('th',{key:c},c)))),
        h('tbody',null,rows.length?rows.map(r=>h('tr',{key:r.id},
          h('td',null,vnDateFromISO(r.date||'')),
          h('td',null,h('div',{style:{fontWeight:600}},r.empName||'—'),h('div',{style:{fontSize:11,color:'var(--tx2)'}},[r.empId,r.dept].filter(Boolean).join(' · '))),
          h('td',{style:{minWidth:260,whiteSpace:'pre-wrap'}},r.error||'—'),
          h('td',null,h('span',{style:{fontWeight:650,color:numFmt(r.damage)>0?'#A32D2D':'var(--tx2)'}},money(r.damage))),
          h('td',null,h('div',null,r.updatedBy||r.createdBy||'—'),r.updatedAt&&h('div',{style:{fontSize:11,color:'var(--tx2)'}},r.updatedAt)),
          h('td',null,h('div',{style:{display:'flex',gap:4}},
            h('button',{className:'bi',title:'Sửa',onClick:()=>{setEdit(r);setModal(true);}},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
            h('button',{className:'bdel',title:'Xóa',onClick:()=>remove(r)},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
          ))
        )):h('tr',null,h('td',{colSpan:6,className:'empty-st'},'Chưa có lỗi nhân viên nào.')))
      )),
      modal&&h(EmployeeErrorForm,{record:edit,employees,currentUser,onSave:save,onClose:()=>{setModal(false);setEdit(null);}})
    )
  );
}
function EmployeeUniformForm({record,employees,currentUser,onSave,onClose}){
  const[f,sf]=useState(record?{amount:0,...record}:{date:isoDate(),empId:'',uniformType:'',amount:0});
  const staff=(employees||[]).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi'));
  const uniformTypes=['Bộ đồng phục','Áo đồng phục','Quần đồng phục','Mũ','Tạp dề','Giày / Ủng','Áo khoác'];
  const submit=()=>{
    const emp=staff.find(e=>String(e.id)===String(f.empId));
    if(!f.date){window.showToast('Chọn ngày phát đồng phục.','warn');return;}
    if(!emp){window.showToast('Chọn nhân viên nhận đồng phục.','warn');return;}
    const uniformType=String(f.uniformType||'').trim();
    if(!uniformType){window.showToast('Nhập loại đồng phục.','warn');return;}
    const amount=Math.max(0,numFmt(f.amount));
    onSave({...f,date:f.date,empId:emp.id,empName:emp.name||emp.id,dept:emp.dept||'',uniformType,amount,
      createdBy:record?.createdBy||currentUser.name,createdAt:record?.createdAt||fmtDT(),updatedBy:currentUser.name,updatedAt:fmtDT()});
  };
  return h(Modal,{title:record?'Sửa thông tin cấp đồng phục':'Cấp đồng phục nhân viên',onClose},
    h('div',{className:'g2'},
      h(F,{label:'Ngày phát'},h('input',{type:'date',value:f.date||'',onChange:e=>sf(p=>({...p,date:e.target.value}))})),
      h(F,{label:'Nhân viên'},h('select',{value:f.empId||'',onChange:e=>sf(p=>({...p,empId:e.target.value}))},
        h('option',{value:''},'— Chọn nhân viên —'),
        staff.map(e=>h('option',{key:e.id,value:e.id},(e.name||e.id)+(e.dept?' · '+e.dept:'')))
      ))
    ),
    h(F,{label:'Loại đồng phục'},h('input',{list:'employee-uniform-type-options',value:f.uniformType||'',onChange:e=>sf(p=>({...p,uniformType:e.target.value})),placeholder:'Ví dụ: Bộ đồng phục, áo, mũ...'}),
      h('datalist',{id:'employee-uniform-type-options'},uniformTypes.map(type=>h('option',{key:type,value:type})))
    ),
    h(F,{label:'Giá trị (đ)'},h(NumInput,{value:f.amount||'',onChange:v=>sf(p=>({...p,amount:v})),placeholder:'0'})),
    h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:submit},'Lưu'))
  );
}

function EmployeeUniformsTab({records,setRecords,employees,currentUser,canEdit=true,canDelete=true}){
  const today=isoDate();
  const[modal,setModal]=useState(false);const[edit,setEdit]=useState(null);const[q,setQ]=useState('');const[period,setPeriod]=useState('year');const[year,setYear]=useState(today.slice(0,4));const[month,setMonth]=useState(today.slice(0,7));const[empFilter,setEmpFilter]=useState('all');
  const employeeOptions=(employees||[]).slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'vi'));
  const years=[...new Set([today.slice(0,4),...(records||[]).map(r=>String(r.date||'').slice(0,4)).filter(v=>/^\d{4}$/.test(v))])].sort((a,b)=>b.localeCompare(a));
  const datePrefix=period==='month'?month:year;
  const rows=(records||[]).filter(r=>(!datePrefix||String(r.date||'').startsWith(datePrefix))&&(empFilter==='all'||String(r.empId)===String(empFilter))&&(!q||[r.empName,r.empId,r.dept,r.uniformType,r.updatedBy].some(v=>String(v||'').toLowerCase().includes(q.toLowerCase())))).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
  const totalAmount=rows.reduce((sum,r)=>sum+Math.max(0,numFmt(r.amount)),0);
  const money=v=>Number(v||0).toLocaleString('vi-VN')+'đ';
  const save=data=>{
    if(edit)setRecords(prev=>(prev||[]).map(row=>row.id===edit.id?{...row,...data}:row));
    else setRecords(prev=>[{...data,id:'DP'+uid()},...(prev||[])]);
    setModal(false);setEdit(null);window.showToast(edit?'Đã cập nhật thông tin cấp đồng phục.':'Đã ghi nhận cấp đồng phục.','success');
  };
  const remove=async row=>{
    const ok=await window.scfConfirm('Xóa lần cấp '+(row.uniformType||'đồng phục')+' cho '+(row.empName||'nhân viên')+'?','Xóa lịch sử cấp đồng phục',true);
    if(!ok)return;
    setRecords(prev=>(prev||[]).filter(item=>item.id!==row.id));window.showToast('Đã xóa lịch sử cấp đồng phục.','success');
  };
  const exportCols=[['date','Ngày phát'],['empId','Mã NV'],['empName','Tên nhân viên'],['dept','Bộ phận'],['uniformType','Loại đồng phục'],['amount','Giá trị'],['updatedBy','Người cập nhật'],['updatedAt','Thời gian cập nhật']];
  const hasActions=canEdit||canDelete;
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-shirt',style:{fontSize:20}}),'Cấp đồng phục nhân viên'),
    h('div',{className:'att-stat'},
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Số lần cấp'),h('div',{style:{fontSize:24,fontWeight:650,color:'var(--pri3)'}},rows.length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Tổng chi'),h('div',{style:{fontSize:24,fontWeight:650,color:'var(--pri3)'}},money(totalAmount)))
    ),
    h('div',{className:'card'},
      h('div',{style:{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap',marginBottom:10}},
        h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
          h(SearchBar,{value:q,onChange:setQ,placeholder:'Tìm nhân viên, loại đồng phục...'}),
          h('select',{value:period,onChange:e=>setPeriod(e.target.value),style:{minWidth:120}},
            h('option',{value:'year'},'Cả năm'),h('option',{value:'month'},'Theo tháng')
          ),
          period==='year'?h('select',{value:year,onChange:e=>setYear(e.target.value),style:{width:105}},years.map(value=>h('option',{key:value,value},value))):h('input',{type:'month',value:month,onChange:e=>setMonth(e.target.value),style:{width:145}}),
          h('select',{value:empFilter,onChange:e=>setEmpFilter(e.target.value),style:{minWidth:190}},
            h('option',{value:'all'},'Tất cả nhân viên'),employeeOptions.map(e=>h('option',{key:e.id,value:e.id},e.name||e.id))
          )
        ),
        h('div',{style:{display:'flex',gap:6}},
          h(ExportBtn,{onClick:()=>xlsxExport(rows,exportCols,'Cap_dong_phuc_nhan_vien')}),
          canEdit&&h(AddBtn,{onClick:()=>{setEdit(null);setModal(true);},label:'Cấp đồng phục'})
        )
      ),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Ngày phát','Tên nhân viên','Loại đồng phục','Giá trị','Người cập nhật',hasActions?'':''].map((c,index)=>h('th',{key:c+'-'+index},c)))),
        h('tbody',null,rows.length?rows.map(r=>h('tr',{key:r.id},
          h('td',null,vnDateFromISO(r.date||'')),
          h('td',null,h('div',{style:{fontWeight:600}},r.empName||'—'),h('div',{style:{fontSize:11,color:'var(--tx2)'}},[r.empId,r.dept].filter(Boolean).join(' · '))),
          h('td',{style:{minWidth:220,fontWeight:600}},r.uniformType||'—'),
          h('td',{style:{fontWeight:650,whiteSpace:'nowrap'}},money(r.amount)),
          h('td',null,h('div',null,r.updatedBy||r.createdBy||'—'),r.updatedAt&&h('div',{style:{fontSize:11,color:'var(--tx2)'}},r.updatedAt)),
          hasActions&&h('td',null,h('div',{style:{display:'flex',gap:4}},
            canEdit&&h('button',{className:'bi',title:'Sửa',onClick:()=>{setEdit(r);setModal(true);}},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
            canDelete&&h('button',{className:'bdel',title:'Xóa',onClick:()=>remove(r)},h('i',{className:'ti ti-trash',style:{fontSize:15}}))
          ))
        )):h('tr',null,h('td',{colSpan:hasActions?6:5,className:'empty-st'},'Chưa có lịch sử cấp đồng phục.'))),
        h('tfoot',null,h('tr',{style:{background:'var(--bg2)',fontWeight:700}},
          h('td',{colSpan:3,style:{textAlign:'right'}},'Tổng chi'),
          h('td',{style:{whiteSpace:'nowrap',color:'var(--pri3)'}},money(totalAmount)),
          h('td',{colSpan:hasActions?2:1},'')
        ))
      )),
      modal&&h(EmployeeUniformForm,{record:edit,employees,currentUser,onSave:save,onClose:()=>{setModal(false);setEdit(null);}})
    )
  );
}
function calcLeaveDays(fromDate,toDate){
  const from=parseAnyDate(fromDate);
  const to=parseAnyDate(toDate);
  if(!from||!to)return null;
  from.setHours(0,0,0,0);
  to.setHours(0,0,0,0);
  const diff=Math.round((to-from)/86400000)+1;
  return diff>0?diff:0;
}

function LeaveForm({record,employees,currentUser,onSave,onClose}) {
  const canManage=currentUser.role==='admin'||currentUser.role==='manager';
  const[f,sf]=useState(record?{...record}:{empId:canManage?'':currentUser.id,fromDate:isoDate(),toDate:isoDate(),days:1,type:'paid',reason:'',note:''});
  const autoDaysRef=useRef(calcLeaveDays((record&&record.fromDate)||isoDate(),(record&&record.toDate)||isoDate())||1);
  const emp=employees.find(e=>e.id===f.empId)||currentUser;
  useEffect(()=>{
    const autoDays=calcLeaveDays(f.fromDate,f.toDate);
    if(autoDays===null)return;
    const currentDays=numFmt(f.days);
    const prevAuto=autoDaysRef.current;
    if(!record||currentDays===0||currentDays===prevAuto)sf(p=>({...p,days:autoDays}));
    autoDaysRef.current=autoDays;
  },[f.fromDate,f.toDate]);
  const submit=()=>{if(!f.empId){window.showToast('Chọn nhân viên.','warn');return;}if(!f.fromDate||!f.toDate){window.showToast('Chọn thời gian nghỉ.','warn');return;}const leaveDays=calcLeaveDays(f.fromDate,f.toDate);if(leaveDays===0){window.showToast('Ngày đến phải bằng hoặc sau ngày bắt đầu.','warn');return;}if(!f.reason){window.showToast('Vui lòng nhập lý do nghỉ.','warn');return;}if(numFmt(f.days)<=0){window.showToast('Số ngày nghỉ không hợp lệ.','warn');return;}onSave({...f,days:numFmt(f.days)||leaveDays||1,empName:emp.name,dept:emp.dept||'',status:f.status||'pending',createdBy:record?.createdBy||currentUser.name,createdAt:record?.createdAt||fmtDT(),updatedBy:currentUser.name,updatedAt:fmtDT()});};
  return h(Modal,{title:record?'Sửa đơn xin nghỉ':'Tạo đơn xin nghỉ',onClose},
    canManage&&h(F,{label:'Nhân viên'},h('select',{value:f.empId,onChange:e=>sf(p=>({...p,empId:e.target.value}))},h('option',{value:''},'-- Chọn nhân viên --'),employees.map(e=>h('option',{key:e.id,value:e.id},e.id+' - '+e.name)))),
    h('div',{className:'g3'},
      h(F,{label:'Từ ngày'},h('input',{type:'date',value:f.fromDate,onChange:e=>sf(p=>({...p,fromDate:e.target.value}))})),
      h(F,{label:'Đến ngày'},h('input',{type:'date',value:f.toDate,onChange:e=>sf(p=>({...p,toDate:e.target.value}))})),
      h(F,{label:'Số ngày'},h('input',{value:f.days,onChange:e=>sf(p=>({...p,days:e.target.value}))}))
    ),
    h(F,{label:'Hình thức'},h('select',{value:f.type,onChange:e=>sf(p=>({...p,type:e.target.value}))},h('option',{value:'paid'},'Nghỉ phép'),h('option',{value:'unpaid'},'Nghỉ không lương'),h('option',{value:'sick'},'Nghỉ ốm'),h('option',{value:'other'},'Khác'))),
    h(F,{label:'Lý do'},h('textarea',{rows:3,value:f.reason,onChange:e=>sf(p=>({...p,reason:e.target.value}))})),
    h(F,{label:'Ghi chú'},h('input',{value:f.note||'',onChange:e=>sf(p=>({...p,note:e.target.value}))})),
    h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:submit},'Lưu đơn'))
  );
}

function LeaveReviewModal({record,currentUser,onSave,onClose}){
  const[f,sf]=useState({status:record.status==='rejected'?'rejected':'approved',approvedDays:record.approvedDays??record.days??1,reviewNote:record.reviewNote||''});
  const s=(k,v)=>sf(p=>({...p,[k]:v}));
  const submit=()=>{
    if(f.status==='approved'&&numFmt(f.approvedDays)<=0){window.showToast('Nhập số ngày duyệt.','warn');return;}
    if(f.status==='approved'&&numFmt(f.approvedDays)>numFmt(record.days||0)&&!confirm('Số ngày duyệt đang lớn hơn số ngày đề nghị. Vẫn tiếp tục?'))return;
    if(f.status==='rejected'&&!f.reviewNote){window.showToast('Nhập lý do từ chối.','warn');return;}
    onSave({...record,status:f.status,approvedDays:f.status==='approved'?numFmt(f.approvedDays):0,reviewNote:f.reviewNote||'',approvedBy:currentUser.name,approvedAt:fmtDT(),updatedBy:currentUser.name,updatedAt:fmtDT()});
  };
  return h(Modal,{title:'Duyệt đơn nghỉ - '+(record.empName||''),onClose},
    h('div',{style:{background:'var(--bg2)',borderRadius:'var(--r)',padding:'10px 12px',fontSize:13,marginBottom:10,lineHeight:1.6}},
      h('div',null,h('b',null,record.empName||'—'),' · ',record.dept||''),
      h('div',{style:{marginTop:4,color:'var(--tx2)'}},'Từ '+vnDateFromISO(record.fromDate||'')+' đến '+vnDateFromISO(record.toDate||'')+' · Đề nghị '+numFmt(record.days||0)+' ngày'),
      h('div',{style:{marginTop:4,color:'var(--tx2)'}},record.reason||'—')
    ),
    h(F,{label:'Kết quả duyệt'},h('select',{value:f.status,onChange:e=>s('status',e.target.value)},
      h('option',{value:'approved'},'Duyệt'),
      h('option',{value:'rejected'},'Từ chối')
    )),
    f.status==='approved'&&h(F,{label:'Số ngày duyệt'},h('input',{type:'number',min:0,step:'0.5',value:f.approvedDays,onChange:e=>s('approvedDays',numFmt(e.target.value))})),
    h(F,{label:f.status==='approved'?'Ghi chú duyệt':'Lý do từ chối'},h('textarea',{rows:3,value:f.reviewNote,onChange:e=>s('reviewNote',e.target.value),placeholder:f.status==='approved'?'Ví dụ: duyệt 0.5 ngày, nghỉ không lương...':'Nêu rõ lý do từ chối...'})),
    h(Row,null,h('button',{onClick:onClose},'Hủy'),h('button',{className:'bp',onClick:submit},'Xác nhận'))
  );
}

function LeaveTab({leaves,setLeaves,employees,currentUser}) {
  const canManage=currentUser.role==='admin'||currentUser.role==='manager';
  const[modal,setModal]=useState(false);const[edit,setEdit]=useState(null);const[review,setReview]=useState(null);const[q,setQ]=useState('');const[month,setMonth]=useState(isoDate().slice(0,7));const[statusFilter,setStatusFilter]=useState('all');const[deptFilter,setDeptFilter]=useState('all');const[empFilter,setEmpFilter]=useState('all');
  const baseRows=leaves.filter(r=>canManage||r.empId===currentUser.id);
  const deptOptions=[...new Set(baseRows.map(r=>r.dept).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  const empOptions=[...new Map(baseRows.filter(r=>deptFilter==='all'||r.dept===deptFilter).map(r=>[r.empId,{id:r.empId,name:r.empName||r.empId}])).values()];
  const matchesSearch=r=>!q||[r.empName,r.empId,r.reason,r.status,r.type,r.reviewNote,r.note].some(x=>(x||'').toLowerCase().includes(q.toLowerCase()));
  const scopedRows=baseRows.filter(r=>(!month||String(r.fromDate||'').startsWith(month))&&(deptFilter==='all'||r.dept===deptFilter)&&(empFilter==='all'||r.empId===empFilter)&&matchesSearch(r));
  const rows=scopedRows.filter(r=>statusFilter==='all'||r.status===statusFilter);
  const save=d=>{if(edit)setLeaves(p=>p.map(x=>x.id===edit.id?{...x,...d}:x));else setLeaves(p=>[{...d,id:'NP'+uid()},...p]);setModal(false);setEdit(null);};
  const reviewSave=d=>{setLeaves(p=>p.map(x=>x.id===d.id?{...x,...d}:x));setReview(null);};
  const typeLabel={paid:'Nghỉ phép',unpaid:'Không lương',sick:'Nghỉ ốm',other:'Khác'};
  return h('div',null,
    h('div',{className:'ptitle'},h('i',{className:'ti ti-calendar-minus',style:{fontSize:20}}),'Xin phép nghỉ'),
    h('div',{className:'att-stat'},
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Số đơn'),h('div',{style:{fontSize:24,fontWeight:650,color:'var(--pri3)'}},rows.length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Chờ duyệt'),h('div',{style:{fontSize:24,fontWeight:650,color:'#854F0B'}},rows.filter(r=>r.status==='pending').length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Đã duyệt'),h('div',{style:{fontSize:24,fontWeight:650,color:'#2d6a4f'}},rows.filter(r=>r.status==='approved').length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Từ chối'),h('div',{style:{fontSize:24,fontWeight:650,color:'#A32D2D'}},rows.filter(r=>r.status==='rejected').length)),
      h('div',{className:'sc'},h('div',{style:{fontSize:12,color:'var(--tx2)'}},'Ngày nghỉ duyệt'),h('div',{style:{fontSize:24,fontWeight:650,color:'var(--pri3)'}},rows.filter(r=>r.status==='approved').reduce((s,r)=>s+numFmt((r.approvedDays??r.days)||0),0)))
    ),
    h('div',{className:'card'},
      h('div',{style:{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap',marginBottom:10}},
        h('div',{style:{display:'flex',gap:6,flexWrap:'wrap'}},
          h(SearchBar,{value:q,onChange:setQ,placeholder:'Tìm đơn nghỉ...'}),
          h('input',{type:'month',value:month,onChange:e=>setMonth(e.target.value),style:{width:145}}),
          canManage&&h('select',{value:statusFilter,onChange:e=>setStatusFilter(e.target.value),style:{minWidth:130}},
            h('option',{value:'all'},'Tất cả trạng thái'),
            h('option',{value:'pending'},'Chờ duyệt'),
            h('option',{value:'approved'},'Đã duyệt'),
            h('option',{value:'rejected'},'Từ chối')
          ),
          canManage&&h('select',{value:deptFilter,onChange:e=>{setDeptFilter(e.target.value);setEmpFilter('all');},style:{minWidth:150}},
            h('option',{value:'all'},'Tất cả bộ phận'),
            deptOptions.map(d=>h('option',{key:d,value:d},d))
          ),
          canManage&&h('select',{value:empFilter,onChange:e=>setEmpFilter(e.target.value),style:{minWidth:170}},
            h('option',{value:'all'},deptFilter==='all'?'Tất cả nhân viên':'Nhân viên trong bộ phận'),
            empOptions.map(e=>h('option',{key:e.id,value:e.id},e.name+' ('+e.id+')'))
          )
        ),
        h('div',{style:{display:'flex',gap:6}},h(ExportBtn,{onClick:()=>xlsxExport(rows,[['fromDate','Từ ngày'],['toDate','Đến ngày'],['empId','Mã NV'],['empName','Nhân viên'],['dept','Bộ phận'],['type','Hình thức'],['days','Số ngày đề nghị'],['approvedDays','Số ngày duyệt'],['reason','Lý do'],['status','Trạng thái'],['reviewNote','Ghi chú duyệt'],['approvedBy','Người duyệt']],'Xin_phep_nghi')}),h(AddBtn,{onClick:()=>{setEdit(null);setModal(true);},label:'Tạo đơn nghỉ'}))
      ),
      h('div',{className:'tw'},h('table',null,
        h('thead',null,h('tr',null,...['Thời gian','Nhân viên','Hình thức','Ngày nghỉ','Lý do','Trạng thái',''].map(c=>h('th',{key:c},c)))),
        h('tbody',null,rows.length?rows.map(r=>h('tr',{key:r.id},
          h('td',null,vnDateFromISO(r.fromDate)+' - '+vnDateFromISO(r.toDate)),
          h('td',null,h('div',{style:{fontWeight:500}},r.empName),h('div',{style:{fontSize:11,color:'var(--tx2)'}},r.empId+' • '+(r.dept||''))),
          h('td',null,typeLabel[r.type]||r.type),
          h('td',null,h('div',{style:{fontWeight:600}},numFmt(r.days||0)+' ngày'),r.status==='approved'&&h('div',{style:{fontSize:11,color:'var(--tx2)'}},'Duyệt: '+numFmt((r.approvedDays??r.days)||0)+' ngày')),
          h('td',null,h('div',null,r.reason),r.reviewNote&&h('div',{style:{fontSize:11,color:r.status==='rejected'?'#A32D2D':'#185FA5',maxWidth:220,marginTop:3}},'QL: '+r.reviewNote)),
          h('td',null,h('span',{className:'badge',style:{background:r.status==='approved'?'#EAF3DE':r.status==='rejected'?'#FCEBEB':'#FAEEDA',color:r.status==='approved'?'#3B6D11':r.status==='rejected'?'#A32D2D':'#854F0B'}},r.status==='approved'?'Đã duyệt':r.status==='rejected'?'Từ chối':'Chờ duyệt')),
          h('td',null,h('div',{style:{display:'flex',gap:4}},
            canManage&&r.status==='pending'&&h('button',{style:{fontSize:11,padding:'4px 8px'},onClick:()=>setReview({...r,status:'approved'})},'Duyệt'),
            canManage&&r.status==='pending'&&h('button',{style:{fontSize:11,padding:'4px 8px',color:'#A32D2D',borderColor:'#F7C1C1'},onClick:()=>setReview({...r,status:'rejected'})},'Từ chối'),
            h('button',{className:'bi',onClick:()=>{setEdit(r);setModal(true);}},h('i',{className:'ti ti-edit',style:{fontSize:15}})),
            canManage&&h('button',{className:'bdel',onClick:()=>window.scfConfirm('Bạn có chắc muốn xóa đơn nghỉ này?','Xóa đơn nghỉ',true).then(ok=>{if(ok){setLeaves(p=>p.filter(x=>x.id!==r.id));window.showToast('Đã xóa đơn nghỉ','success');}})},'Xóa')
          ))
        )):h('tr',null,h('td',{colSpan:7,className:'empty-st'},'Chưa có đơn xin nghỉ.')))
      )),
      modal&&h(LeaveForm,{record:edit,employees,currentUser,onSave:save,onClose:()=>{setModal(false);setEdit(null);}}),
      review&&h(LeaveReviewModal,{record:review,currentUser,onSave:reviewSave,onClose:()=>setReview(null)})
    )
  );
}

/* ═══════════ GIAI ĐOẠN 3: BÁN HÀNG ═══════════ */
