const cfg = window.CASE_CONFIG;
const key = `case-study-${cfg.case}`;
let records = JSON.parse(localStorage.getItem(key) || "[]");
let editingId = null;
const form = document.getElementById("recordForm");
const body = document.getElementById("tableBody");
const message = document.getElementById("message");
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function save(){ localStorage.setItem(key, JSON.stringify(records)); render(); }
function makeControl(f){
  let control;
  if(f.type==="select"){
    control=document.createElement("select");
    control.innerHTML='<option value="">Select '+esc(f.label)+'</option>'+f.extra.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("");
  }else{
    control=document.createElement("input");
    control.type=f.type;
    if(f.extra && (f.type==="text"||f.type==="email")) control.maxLength=f.extra;
    if(f.type==="number"){control.min="0";control.step=f.name==="price"?"0.01":"1";}
  }
  control.name=f.name; control.required=true;
  const label=document.createElement("label"); label.className="field";
  label.innerHTML=`<span>${esc(f.label)}</span>`; label.appendChild(control);
  return label;
}
cfg.fields.forEach(f=>form.appendChild(makeControl(f)));
const submit=document.createElement("button"); submit.type="submit"; submit.textContent="Save Record"; form.appendChild(submit);
const cancel=document.createElement("button"); cancel.type="button"; cancel.className="secondary"; cancel.textContent="Cancel Edit"; cancel.hidden=true;
cancel.onclick=()=>resetForm(); form.appendChild(cancel);
function resetForm(){editingId=null;form.reset();document.getElementById("formTitle").textContent="Add New Record";cancel.hidden=true;submit.textContent="Save Record";message.textContent="";}
function validate(v){
  for(const f of cfg.fields){if(!String(v[f.name]??"").trim()) return `${f.label} is required.`;}
  if(cfg.case==="library-system" && !/^\d+$/.test(v.copies)) return "Copies must be a whole number greater than or equal to zero.";
  if(cfg.case==="enrollment-system" && !["Enrolled","Dropped"].includes(v.status)) return "Choose Enrolled or Dropped.";
  if(cfg.case==="student-system"){
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return "Enter a valid email address.";
    if(!["1","2","3","4"].includes(v.year_level)) return "Year level must be from 1 to 4.";
  }
  if(cfg.case==="hotel-booking-system"){
    const a=new Date(v.check_in+"T00:00:00"), b=new Date(v.check_out+"T00:00:00");
    if(Number.isNaN(a.getTime())||Number.isNaN(b.getTime())||a.toISOString().slice(0,10)!==v.check_in||b.toISOString().slice(0,10)!==v.check_out) return "Enter valid dates.";
    if(v.check_out<=v.check_in) return "Check-out must be later than check-in.";
  }
  if(cfg.case==="product-system"){
    if(!/^\d+(\.\d{1,2})?$/.test(v.price)) return "Price must be non-negative with at most two decimal places.";
    if(!/^\d+$/.test(v.stock)) return "Stock must be a whole number greater than or equal to zero.";
  }
  return "";
}
form.addEventListener("submit",e=>{
  e.preventDefault(); const data=new FormData(form), v={};
  cfg.fields.forEach(f=>v[f.name]=String(data.get(f.name)||"").trim());
  const error=validate(v); if(error){message.textContent=error;return;}
  if(editingId!==null){records=records.map(r=>r.id===editingId?{...r,...v}:r);message.textContent="Record updated.";}
  else{records.push({id:Date.now(),...v});message.textContent="Record added.";}
  save();resetForm();
});
function render(){
  document.getElementById("tableHead").innerHTML="<tr><th>ID</th>"+cfg.fields.map(f=>`<th>${esc(f.label)}</th>`).join("")+"<th>Actions</th></tr>";
  body.innerHTML=records.length?records.map(r=>`<tr><td>${esc(r.id)}</td>${cfg.fields.map(f=>`<td>${f.name==="price"?Number(r[f.name]).toFixed(2):esc(r[f.name])}</td>`).join("")}<td><button data-action="view" data-id="${r.id}">View</button><button data-action="edit" data-id="${r.id}">Edit</button><button class="danger" data-action="delete" data-id="${r.id}">Delete</button></td></tr>`).join(""):`<tr><td colspan="${cfg.fields.length+2}">No records found.</td></tr>`;
}
body.addEventListener("click",e=>{
  const b=e.target.closest("button[data-action]"); if(!b)return;
  const id=Number(b.dataset.id), r=records.find(x=>x.id===id); if(!r)return;
  if(b.dataset.action==="view"){
    document.getElementById("details").innerHTML=`<div class="detail-row"><b>ID:</b> ${esc(r.id)}</div>`+cfg.fields.map(f=>`<div class="detail-row"><b>${esc(f.label)}:</b> ${esc(f.name==="price"?Number(r[f.name]).toFixed(2):r[f.name])}</div>`).join("");
    document.getElementById("detailsDialog").showModal();
  }else if(b.dataset.action==="edit"){
    editingId=id;cfg.fields.forEach(f=>form.elements[f.name].value=r[f.name]);document.getElementById("formTitle").textContent="Edit Record";cancel.hidden=false;submit.textContent="Update Record";message.textContent="";
    window.scrollTo({top:0,behavior:"smooth"});
  }else if(b.dataset.action==="delete"){
    if(confirm("Are you sure you want to delete this record?")){records=records.filter(x=>x.id!==id);save();message.textContent="Record deleted.";}
  }
});
render();
