(() => {
  const templateKey="patnex-version-b-military-templates-v1";
  const profileKey="patnex-version-b-measurement-profiles-v1";
  const usabilityKey="patnex-version-b-usability-sessions-v1";
  const generatedKey="patnex-version-b-generated-drafts-v1";
  const geometryKey="patnex-version-b-geometry-v1";
  const seamKey="patnex-version-b-seam-allowances-v1";
  const gradingKey="patnex-version-b-grading-v1";
  const featureKey="patnex-version-b-pattern-features-v1";
  const validationKey="patnex-version-b-validation-v1";
  const historyKey="patnex-version-b-geometry-history-v1";

  const clone=value=>JSON.parse(JSON.stringify(value));
  const loadJson=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")||clone(fallback);}catch(_){return clone(fallback);}};
  const saveJson=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const uid=prefix=>`${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;

  const demonstrationTemplates=[
    {
      id:"TPL-FIELD-SHIRT-M1",name:"Military Field Shirt · Demonstration",category:"Military field shirt",version:"Demo 1",
      source:"Demonstration reference — not specialist-verified",description:"Editable reference block with front, back, sleeves, collar, cuffs and chest pockets.",
      components:["Front bodice","Back bodice","Two-piece sleeve","Stand collar","Cuffs","Chest pocket"],
      measurementRequirements:["chest","garment_length","sleeve_length"],
      parameters:{easeChestCm:12,easeLengthCm:8,collarEaseCm:2,sleeveEaseCm:4},
      geometryTemplate:"field-shirt"
    },
    {
      id:"TPL-UNIFORM-TROUSER-M1",name:"Uniform Trouser · Demonstration",category:"Military trousers",version:"Demo 1",
      source:"Demonstration reference — not specialist-verified",description:"Editable reference block with front, back, waistband and hem components.",
      components:["Front trouser","Back trouser","Waistband","Hem cuffs"],
      measurementRequirements:["waist","hip","inseam","outseam"],
      parameters:{easeWaistCm:6,easeHipCm:8,hemEaseCm:1},
      geometryTemplate:"trousers"
    },
    {
      id:"TPL-UTILITY-VEST-M1",name:"Utility Vest · Demonstration",category:"Military vest",version:"Demo 1",
      source:"Demonstration reference — not specialist-verified",description:"Editable reference vest block with front, back and utility pocket components.",
      components:["Front vest","Back vest","Utility pockets","Shoulder straps"],
      measurementRequirements:["chest","garment_length","shoulder"],
      parameters:{easeChestCm:10,easeLengthCm:5,strapEaseCm:2},
      geometryTemplate:"vest"
    }
  ];

  const profileDefaults=[
    {id:"PROF-DEMO-FIELD-M",name:"Field Shirt M · Demonstration",category:"Body",unit:"cm",kind:"body",
      measurements:[
        {name:"Chest circumference",value:96,unit:"cm",category:"Body",description:"Body chest reference"},
        {name:"Waist circumference",value:82,unit:"cm",category:"Body",description:"Body waist reference"},
        {name:"Shoulder width",value:44,unit:"cm",category:"Body",description:"Body shoulder reference"},
        {name:"Garment length",value:72.5,unit:"cm",category:"Pattern",description:"Target pattern length"}
      ]},
    {id:"PROF-DEMO-TROUSER-M",name:"Trouser M · Demonstration",category:"Body",unit:"cm",kind:"body",
      measurements:[
        {name:"Waist circumference",value:82,unit:"cm",category:"Body",description:"Body waist reference"},
        {name:"Hip circumference",value:98,unit:"cm",category:"Body",description:"Body hip reference"},
        {name:"Inseam",value:80,unit:"cm",category:"Body",description:"Body inseam reference"},
        {name:"Outseam",value:108,unit:"cm",category:"Pattern",description:"Target pattern outseam"}
      ]}
  ];
  const measurementGuide=profile=>{
    const measurements=Array.isArray(profile.measurements)?profile.measurements:[];
    const markerFor=name=>{
      const value=String(name||"").toLowerCase();
      if(/chest|bust|waist|hip|shoulder|arm|neck|inseam|outseam|length|محيط|صدر|خصر|ورك|كتف|طول|ذراع|رقبة|فخذ/.test(value)) return "body";
      return "custom";
    };
    const values=measurements.map(item=>{
      const value=Number(item.value);
      const display=Number.isFinite(value)?value.toFixed(Number.isInteger(value)?0:1):"—";
      const marker=markerFor(item.name);
      return `<div class="measurement-guide-value" data-measurement-marker="${marker}"><span>${esc(item.name)}</span><b>${display} <small>${esc(profile.unit)}</small></b></div>`;
    }).join("");
        return `<div class="measurement-guide-layout">
      <figure class="measurement-guide-figure" role="img" aria-label="Full body fitting mannequin with marked measurement locations">
        <div class="measurement-mannequin">
          <img class="measurement-mannequin-photo" src="../assets/images/measurement-3d-reference.png" alt="3D full body fitting mannequin" loading="lazy">
          <svg class="measurement-mannequin-markers" viewBox="0 0 350 540" aria-hidden="true">
            <g class="measurement-marker marker-shoulder"><path d="M130 113l39 8m-32-15l-7 15m120-8l-39 8m32-15l7 15"/></g>
            <g class="measurement-marker marker-chest"><path d="M130 151h127m-127-7v14m127-14v14"/><path d="M134 151l10-6v12zM253 151l-10-6v12z"/></g>
            <g class="measurement-marker marker-waist"><path d="M145 191h98m-98-7v14m98-14v14"/><path d="M149 191l10-6v12zM239 191l-10-6v12z"/></g>
            <g class="measurement-marker marker-hip"><path d="M132 255h125m-125-7v14m125-14v14"/><path d="M136 255l10-6v12zM253 255l-10-6v12z"/></g>
            <g class="measurement-marker marker-length"><path d="M294 84v418m-8-410l8-8 8 8m-16 402l8 8 8-8"/></g>
            <g class="measurement-marker marker-inseam"><path d="M177 287v191m-7-183l7-8 7 8m-14 175l7 8 7-8"/></g>
          </svg>
          <span class="measurement-marker-label label-shoulder">Shoulder</span><span class="measurement-marker-label label-chest">Chest / bust</span><span class="measurement-marker-label label-waist">Waist</span><span class="measurement-marker-label label-hip">Hip</span><span class="measurement-marker-label label-length">Length</span><span class="measurement-marker-label label-inseam">Inseam</span>
        </div>
        <figcaption>Measurement points on a full body form</figcaption>
      </figure>
      <div class="measurement-guide-values">${values||'<span class="tiny muted">Add measurements to see profile values.</span>'}</div>
    </div>`;

  };

  let templates=loadJson(templateKey,demonstrationTemplates);
  let profiles=loadJson(profileKey,profileDefaults);

  const ensureProjectProfileList=()=>{
    const project=window.PATNEX_PROJECTS?.activeProject?.();
    if(!project)return;
    project.data ||= {};
    project.data[templateKey] ||= clone(templates);
    project.data[profileKey] ||= clone(profiles);
  };

  const piece=(id,name,coordinates,metadata={})=>{
    const vertices=coordinates.map((point,index)=>({id:`V-${id}-${index+1}`,x:point[0],y:point[1],kind:"boundary"}));
    const edges=vertices.map((vertex,index)=>({id:`E-${id}-${index+1}`,from:vertex.id,to:vertices[(index+1)%vertices.length].id,type:"line"}));
    return{id,name,closed:true,vertices,edges,curves:[],measurements:[],metadata};
  };

  const measurementValue=(profile,name)=>{
    return profile?.measurements?.find(item=>item.name===name)?.value||null;
  };

  const generateGeometry=(template,profile)=>{
    const kind=template.geometryTemplate;
    const chest=Number(measurementValue(profile,"Chest circumference"))||96;
    const waist=Number(measurementValue(profile,"Waist circumference"))||82;
    const hip=Number(measurementValue(profile,"Hip circumference"))||98;
    const shoulder=Number(measurementValue(profile,"Shoulder width"))||44;
    const garmentLength=Number(measurementValue(profile,"Garment length"))||72.5;
    const inseam=Number(measurementValue(profile,"Inseam"))||80;
    const outseam=Number(measurementValue(profile,"Outseam"))||108;
    const unitScale=profile.unit==="in"?25.4:10;
    const scale=profile.unit==="in"?1:1;
    const pieces=[];
    if(kind==="trousers"){
      const waistWidth=(waist+template.parameters.easeWaistCm)*unitScale/2;
      const hipWidth=(hip+template.parameters.easeHipCm)*unitScale/2;
      const length=outseam*unitScale;
      pieces.push(piece("TR-FR-01","Uniform trouser · front",[[300-waistWidth/2,120],[300+waistWidth/2,120],[300+hipWidth/2,260],[300+hipWidth/3,120+length],[300-hipWidth/3,120+length],[300-hipWidth/2,260]],{baseSize:"M",component:"Front trouser",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("TR-BK-01","Uniform trouser · back",[[520-waistWidth/2,120],[520+waistWidth/2,120],[520+hipWidth/2,260],[520+hipWidth/3,120+length],[520-hipWidth/3,120+length],[520-hipWidth/2,260]],{baseSize:"M",component:"Back trouser",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("TR-WB-01","Waistband",[[300,120+length+30],[300+waistWidth,120+length+30],[300+waistWidth,120+length+70],[300,120+length+70]],{baseSize:"M",component:"Waistband",sourceTemplate:template.id,demoTemplate:true}));
    }else if(kind==="vest"){
      const chestWidth=(chest+template.parameters.easeChestCm)*unitScale/2;
      const length=garmentLength*unitScale;
      pieces.push(piece("VS-FR-01","Utility vest · front",[[300,180],[300+chestWidth/2,180],[300+chestWidth/2,180+length],[300,180+length]],{baseSize:"M",component:"Front vest",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("VS-BK-01","Utility vest · back",[[520,180],[520+chestWidth/2,180],[520+chestWidth/2,180+length],[520,180+length]],{baseSize:"M",component:"Back vest",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("VS-PK-01","Utility pocket",[[300+chestWidth/2+20,280],[300+chestWidth/2+100,280],[300+chestWidth/2+100,360],[300+chestWidth/2+20,360]],{baseSize:"M",component:"Utility pockets",sourceTemplate:template.id,demoTemplate:true}));
    }else{
      const chestWidth=(chest+template.parameters.easeChestCm)*unitScale/2;
      const length=garmentLength*unitScale;
      const shoulderWidth=(shoulder+2)*unitScale/2;
      pieces.push(piece("FS-FR-01","Military field shirt · front",[[500-chestWidth/2,180],[500-shoulderWidth/2,130],[500+shoulderWidth/2,130],[500+chestWidth/2,180],[500+chestWidth/2-20,180+length],[500-chestWidth/2+20,180+length]],{baseSize:"M",component:"Front bodice",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("FS-BK-01","Military field shirt · back",[[500-chestWidth/2+350,180],[500-shoulderWidth/2+350,130],[500+shoulderWidth/2+350,130],[500+chestWidth/2+350,180],[500+chestWidth/2+330,180+length],[500-chestWidth/2+330,180+length]],{baseSize:"M",component:"Back bodice",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("FS-SL-01","Military field shirt · sleeve",[[900,230],[1100,230],[1160,470],[960,520]],{baseSize:"M",component:"Sleeve",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("FS-CL-01","Stand collar",[[500-shoulderWidth/2,120],[500+shoulderWidth/2,120],[500+shoulderWidth/2,80],[500-shoulderWidth/2,80]],{baseSize:"M",component:"Collar",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("FS-CF-01","Cuff",[[960,520],[1160,470],[1180,520],[980,570]],{baseSize:"M",component:"Cuffs",sourceTemplate:template.id,demoTemplate:true}));
      pieces.push(piece("FS-PK-01","Chest pocket",[[500-chestWidth/2+20,330],[500-chestWidth/2+120,330],[500-chestWidth/2+120,420],[500-chestWidth/2+20,420]],{baseSize:"M",component:"Chest pocket",sourceTemplate:template.id,demoTemplate:true}));
    }
    const assumptions=[`Editable ${template.name} reference geometry.`,`Parameters use user-entered body/pattern values and exposed ease assumptions.`,`No professional military-uniform accuracy or specialist verification is claimed.`];
    return{pieces,assumptions,template,profile};
  };

  const previewSvg=draft=>{
    const pieces=draft.pieces;
    const bounds=pieces.flatMap(piece=>piece.vertices);
    const xs=bounds.map(point=>point.x),ys=bounds.map(point=>point.y);
    const minX=Math.min(...xs)-30,minY=Math.min(...ys)-30,maxX=Math.max(...xs)+30,maxY=Math.max(...ys)+30;
    const width=maxX-minX,height=maxY-minY;
    const groups=pieces.map(piece=>{
      const d=piece.vertices.map((vertex,index)=>`${index?"L":"M"} ${vertex.x} ${vertex.y}`).join(" ")+" Z";
      return`<g><path d="${d}" fill="#fffefa" fill-opacity=".9" stroke="#242321" stroke-width="2"/><text x="${piece.vertices[0].x}" y="${piece.vertices[0].y-10}" fill="#77736c" font-size="12">${esc(piece.name)}</text></g>`;
    }).join("");
    return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" role="img" aria-label="Generated pattern preview">${groups}</svg>`;
  };

  const acceptDraft=draft=>{
    const active=window.PATNEX_PROJECTS?.activeProject?.();
    if(!active)return false;
    const before=loadJson(geometryKey,{version:2,pieces:[]});
    const history=loadJson(historyKey,{undo:[],redo:[]});
    history.undo.push({model:clone(before),label:"Parametric pattern generation"});
    if(history.undo.length>60)history.undo.shift();
    history.redo=[];
    saveJson(historyKey,history);

    const model={version:2,pieces:draft.pieces,calibration:before.calibration||null,measurements:before.measurements||[],constraints:before.constraints||[],measurementPreferences:before.measurementPreferences||{displayUnit:"cm",overlayVisible:true}};
    saveJson(geometryKey,model);
    const grading=loadJson(gradingKey,{baseSize:"M",activeSize:"M",sizes:[{label:"M",base:true,visible:true}],rules:{}});
    grading.baseSize=grading.baseSize||"M";
    saveJson(gradingKey,grading);
    const seams=loadJson(seamKey,{configs:{}});
    draft.pieces.forEach(piece=>{seams.configs[piece.id]={enabled:true,defaultAmountMm:10,edgeOverrides:{}};});
    saveJson(seamKey,seams);
    const features=loadJson(featureKey,{pieces:{}});
    draft.pieces.forEach(piece=>{
      features.pieces[piece.id]={annotations:{pieceName:piece.name,pieceNumber:piece.id,cutQuantity:"1",fabric:"Reference fabric",note:"Generated editable reference geometry"},features:[]};
    });
    saveJson(featureKey,features);
    const validation={id:`VAL-${Date.now().toString(36)}`,scope:"project",generatedAt:new Date().toISOString(),stale:false,results:[
      {severity:"passed",category:"Project Integrity",message:`Parametric draft contains ${draft.pieces.length} pattern pieces.`,ruleId:"GEN-PIECE-PASS"},
      {severity:"warning",category:"Geometry",message:"Generated geometry requires user review and specialist verification.",action:"Inspect boundaries, ease assumptions and construction details.",ruleId:"GEN-REFERENCE-WARNING"},
      {severity:"info",category:"Measurement",message:"Generation assumptions are documented and user-provided measurements should be reviewed.",action:"Review the selected measurement profile.",ruleId:"GEN-MEASURE-INFO"}
    ]};
    saveJson(validationKey,validation);

    active.data ||= {};
    active.data[generatedKey]={accepted:clone(draft),acceptedAt:new Date().toISOString(),assumptions:draft.assumptions};
    window.PATNEX_PROJECTS.saveActiveProject();
    return true;
  };

  window.PATNEX_PROPOSAL={
    templates:()=>clone(templates),
    profiles:()=>clone(profiles),
    generate:(templateId,profileId,easeOverrides={})=>{
      const template=templates.find(item=>item.id===templateId)||demonstrationTemplates[0];
      const profile=profiles.find(item=>item.id===profileId)||profileDefaults[0];
      const copy=clone(template);
      copy.parameters={...copy.parameters,...easeOverrides};
      return generateGeometry(copy,profile);
    },
    preview:previewSvg,
    accept:acceptDraft
  };

  document.addEventListener("DOMContentLoaded",()=>{
    const root=document.querySelector("[data-screen]");
    if(!root)return;
    const screen=root.dataset.screen;

    if(screen==="templates"){
      const content=root.querySelector(".content");
      if(!content)return;
      content.innerHTML=`
        <div class="pagehead"><div><div class="kicker">MILITARY UNIFORM / FOUNDATION LIBRARY</div><h1>Pattern Templates</h1><p class="subhead">Editable demonstration references — not specialist-verified military patterns.</p></div><button type="button" class="btn primary" data-template-create>Create custom template</button></div>
        <div class="proposal-callout note">No college-provided or specialist-verified dimensions are assumed. Verified College of Design and Arts data can be imported later.</div>
        <div class="template-management-grid" data-template-list></div>`;
      const list=content.querySelector("[data-template-list]");
      const render=()=>{
        list.innerHTML=templates.map(template=>`
          <article class="panel proposal-template-card">
            <div class="panel-hd"><div><h2>${esc(template.name)}</h2><span class="eyebrow">${esc(template.category)} · ${esc(template.version)}</span></div><span class="badge warn">Demo</span></div>
            <div class="panel-bd">
              <p class="small">${esc(template.description)}</p>
              <div class="proposal-components">${template.components.map(component=>`<span class="badge">${esc(component)}</span>`).join("")}</div>
              <div class="tiny muted" style="margin-top:8px"><b>Source:</b> ${esc(template.source)}</div>
              <div class="row" style="margin-top:10px">
                <button type="button" class="btn sm" data-template-use="${esc(template.id)}">Use template</button>
                <button type="button" class="btn sm" data-template-edit="${esc(template.id)}">Edit</button>
                <button type="button" class="btn sm" data-template-duplicate="${esc(template.id)}">Duplicate</button>
              </div>
            </div>
          </article>`).join("");
      };
      render();
      content.addEventListener("click",event=>{
        const use=event.target.closest("[data-template-use]");
        if(use){
          if(window.PATNEX_PROJECTS){
            const template=templates.find(item=>item.id===use.dataset.templateUse);
            const project=window.PATNEX_PROJECTS.createProject(template.name,template.description,template.category,"M");
            project.data ||= {};
            project.data["patnex-template-source"]=clone(template);
            window.PATNEX_PROJECTS.saveRegistry(window.PATNEX_PROJECTS.loadRegistry());
            const matchingProfile=profiles.find(profile=>template.category.includes("trouser")?profile.name.includes("Trouser"):profile.name.includes("Field"))||profiles[0];
            if(window.PATNEX_PROPOSAL&&matchingProfile){
              const draft=window.PATNEX_PROPOSAL.generate(template.id,matchingProfile.id);
              acceptDraft(draft);
            }
            window.location.href="pattern-editor.html";
          }
        }
        const duplicate=event.target.closest("[data-template-duplicate]");
        if(duplicate){
          const source=templates.find(item=>item.id===duplicate.dataset.templateDuplicate);
          if(source){
            const copy=clone(source);copy.id=uid("TPL");copy.name=`${source.name} Copy`;copy.version=`User copy`;
            templates.push(copy);saveJson(templateKey,templates);render();
          }
        }
        const edit=event.target.closest("[data-template-edit]");
        if(edit){
          const template=templates.find(item=>item.id===edit.dataset.templateEdit);
          if(template){
            const name=prompt("Template name",template.name);
            if(name?.trim())template.name=name.trim();
            const description=prompt("Template description",template.description);
            if(description?.trim())template.description=description.trim();
            template.version=`Edited ${new Date().toLocaleDateString()}`;
            saveJson(templateKey,templates);render();
          }
        }
        if(event.target.closest("[data-template-create]")){
          const name=prompt("Template name","My military uniform template");
          if(name?.trim()){
            const copy={id:uid("TPL"),name:name.trim(),category:"Custom military uniform",version:"User 1",source:"User-created editable demonstration",description:"User-created editable reference template.",components:["Front bodice","Back bodice"],measurementRequirements:["chest","garment_length"],parameters:{easeChestCm:10,easeLengthCm:5},geometryTemplate:"field-shirt"};
            templates.push(copy);saveJson(templateKey,templates);render();
          }
        }
      });
    }

    if(screen==="measurements"){
      const content=root.querySelector(".content");
      if(!content)return;
      content.innerHTML=`
        <div class="pagehead"><div><div class="kicker">MEASUREMENTS / PROJECT PROFILE</div><h1>Measurement Profiles</h1><p class="subhead">Separate body references from editable pattern dimensions.</p></div><button type="button" class="btn primary" data-profile-create>Create profile</button></div>
        <div class="proposal-callout note">Body measurements and pattern dimensions are not interchangeable. Ease values are explicit and must be reviewed.</div>
        <div class="measurement-profile-layout">
          <section class="panel"><div class="panel-hd"><h2>Profiles</h2><span class="eyebrow" data-profile-count></span></div><div class="panel-bd" data-profile-list></div></section>
          <section class="panel measurement-guide-panel"><div class="panel-hd"><div><h2>Fit reference</h2><span class="eyebrow">PROFILE VALUES</span></div><span class="badge">Illustrative</span></div><div class="measurement-guide-stage" data-measurement-guide></div><div class="measurement-guide-note">Diagrammatic guide only; not a scanned or calibrated 3D body model.</div></section>
          <section class="panel"><div class="panel-hd"><h2>Profile editor</h2><span class="badge" data-profile-state>Selected</span></div><div class="panel-bd" data-profile-editor></div></section>
        </div>`;
      let selectedId=profiles[0]?.id||null;
      const list=content.querySelector("[data-profile-list]");
      const editor=content.querySelector("[data-profile-editor]");
      const guide=content.querySelector("[data-measurement-guide]");
      const renderList=()=>{
        content.querySelector("[data-profile-count]").textContent=`${profiles.length} profile${profiles.length===1?"":"s"}`;
        list.innerHTML=profiles.map(profile=>`<button type="button" class="proposal-profile-row ${profile.id===selectedId?"active":""}" data-profile-select="${esc(profile.id)}"><span><b>${esc(profile.name)}</b><small>${esc(profile.category)} · ${esc(profile.unit)}</small></span><span class="badge">${profile.kind==="body"?"Body":"Pattern"}</span></button>`).join("");
      };
      const renderEditor=()=>{
        const profile=profiles.find(item=>item.id===selectedId);
        if(!profile){editor.innerHTML='<div class="tiny muted">Create a profile to begin.</div>';guide.innerHTML='<div class="measurement-guide-empty">Select a profile to view its measurements.</div>';return;}
        guide.innerHTML=measurementGuide(profile);
        editor.innerHTML=`
          <div class="two"><div class="field"><label>Profile name</label><input class="control" data-profile-name value="${esc(profile.name)}"></div><div class="field"><label>Unit system</label><select class="control" data-profile-unit><option value="cm" ${profile.unit==="cm"?"selected":""}>Centimeters</option><option value="in" ${profile.unit==="in"?"selected":""}>Inches</option></select></div></div>
          <div class="proposal-measurements" data-profile-measurements>${profile.measurements.map((item,index)=>`
            <div class="proposal-measurement-row"><input class="control" data-measure-name="${index}" value="${esc(item.name)}"><select class="control" data-measure-category="${index}"><option ${item.category==="Body"?"selected":""}>Body</option><option ${item.category==="Pattern"?"selected":""}>Pattern</option></select><input class="control" type="number" step="0.1" data-measure-value="${index}" value="${esc(item.value)}"><input class="control" data-measure-description="${index}" value="${esc(item.description||"")}"></div>`).join("")}</div>
          <div class="row" style="margin-top:10px"><button type="button" class="btn sm" data-profile-add>＋ Add measurement</button><button type="button" class="btn sm" data-profile-duplicate>Duplicate</button><button type="button" class="btn primary sm" data-profile-save>Save profile</button></div>`;
      };
      const persist=()=>{
        saveJson(profileKey,profiles);
        if(window.PATNEX_PROJECTS){
          const active=window.PATNEX_PROJECTS.activeProject();
          if(active){active.data ||= {};active.data[profileKey]=clone(profiles);window.PATNEX_PROJECTS.saveActiveProject();}
        }
      };
      renderList();renderEditor();
      const syncMeasurementMarkers=()=>{
        const active=[...guide.querySelectorAll(".measurement-guide-value[data-measurement-marker='body']")];
        const names=active.map(item=>item.querySelector("span")?.textContent.toLowerCase()||"");
        const has=pattern=>names.some(name=>pattern.test(name));
        const set=(selector,enabled)=>guide.querySelectorAll(selector).forEach(node=>node.classList.toggle("is-active",enabled));
        const chest=has(/chest|bust|صدر/),waist=has(/waist|خصر/),hip=has(/hip|seat|ورك|مقعدة/),shoulder=has(/shoulder|كتف/),inseam=has(/inseam|inside leg|داخلي|بين الرجلين/),length=has(/length|outseam|طول|فخذ/);
        set(".marker-chest",chest);set(".marker-waist",waist);set(".marker-hip",hip);set(".marker-shoulder",shoulder);set(".marker-length",length);set(".marker-inseam",inseam);
        set(".label-chest",chest);set(".label-waist",waist);set(".label-hip",hip);set(".label-shoulder",shoulder);set(".label-length",length);set(".label-inseam",inseam);
      };
      syncMeasurementMarkers();
      content.addEventListener("click",event=>{
        const select=event.target.closest("[data-profile-select]");
        if(select){selectedId=select.dataset.profileSelect;renderList();renderEditor();syncMeasurementMarkers();return;}
        if(event.target.closest("[data-profile-create]")){
          const profile={id:uid("PROF"),name:"Untitled measurement profile",category:"Custom",unit:"cm",kind:"body",measurements:[{name:"Chest circumference",value:96,unit:"cm",category:"Body",description:"Body reference"}]};
          profiles.push(profile);selectedId=profile.id;persist();renderList();renderEditor();syncMeasurementMarkers();return;
        }
        if(event.target.closest("[data-profile-add]")){
          const profile=profiles.find(item=>item.id===selectedId);
          profile?.measurements.push({name:"New measurement",value:0,unit:profile.unit,category:"Body",description:""});
          renderEditor();return;
        }
        if(event.target.closest("[data-profile-duplicate]")){
          const source=profiles.find(item=>item.id===selectedId);
          if(source){const copy=clone(source);copy.id=uid("PROF");copy.name=`${source.name} Copy`;profiles.push(copy);selectedId=copy.id;persist();renderList();renderEditor();syncMeasurementMarkers();}
          return;
        }
        if(event.target.closest("[data-profile-save]")){
          const profile=profiles.find(item=>item.id===selectedId);
          if(profile){
            profile.name=editor.querySelector("[data-profile-name]").value.trim()||profile.name;
            const oldUnit=profile.unit;
            const newUnit=editor.querySelector("[data-profile-unit]").value;
            profile.measurements.forEach((item,index)=>{
              item.name=editor.querySelector(`[data-measure-name="${index}"]`).value.trim()||item.name;
              item.category=editor.querySelector(`[data-measure-category="${index}"]`).value;
              item.value=Number(editor.querySelector(`[data-measure-value="${index}"]`).value)||0;
              item.description=editor.querySelector(`[data-measure-description="${index}"]`).value.trim();
            });
            if(oldUnit!==newUnit){
              const factor=newUnit==="in"?1/2.54:2.54;
              profile.measurements.forEach(item=>{item.value*=factor;});
            }
            profile.unit=newUnit;
            profile.measurements.forEach(item=>{item.unit=profile.unit;});
            persist();renderList();renderEditor();syncMeasurementMarkers();
          }
        }
      });
    }

    if(screen==="new-project"){
      const content=root.querySelector(".content");
      if(!content)return;
      const form=content.querySelector("[data-project-form]");
      if(form){
        const category=form.querySelector("#garment-type");
        if(category&&![...category.options].some(option=>option.value==="Military uniform")){
          category.add(new Option("Military uniform","Military uniform"));
        }
        const panel=form.querySelector(".panel-bd");
        panel?.insertAdjacentHTML("beforeend",`
          <div class="two proposal-project-options">
            <div class="field"><label for="proposal-template">Military reference template</label><select id="proposal-template" class="control" data-proposal-template>${templates.map(template=>`<option value="${esc(template.id)}">${esc(template.name)}</option>`).join("")}</select></div>
            <div class="field"><label for="proposal-profile">Measurement profile</label><select id="proposal-profile" class="control" data-proposal-profile>${profiles.map(profile=>`<option value="${esc(profile.id)}">${esc(profile.name)}</option>`).join("")}</select></div>
          </div>
          <div class="proposal-callout note">Reference template and generated geometry require review. No specialist military accuracy is claimed.</div>
        `);
      }
      document.addEventListener("submit",event=>{
        if(!event.target.matches("[data-project-form]"))return;
        setTimeout(()=>{
          const active=window.PATNEX_PROJECTS?.activeProject?.();
          if(!active)return;
          active.data ||= {};
          active.data["patnex-template-source"]=templates.find(item=>item.id===form.querySelector("[data-proposal-template]")?.value)||null;
          active.data["patnex-selected-measurement-profile"]=profiles.find(item=>item.id===form.querySelector("[data-proposal-profile]")?.value)||null;
          window.PATNEX_PROJECTS.saveActiveProject();
        },0);
      });
    }

    if(screen==="ai-assistant"){
      setTimeout(()=>{
        const panel=document.querySelector("[data-ai-suggestions-panel]");
        if(!panel)return;
        const host=panel.closest(".ai-context-body");
        if(!host||host.querySelector("[data-parametric-generation]"))return;
        host.insertAdjacentHTML("beforeend",`
          <div class="proposal-generation-panel" data-parametric-generation>
            <h3>Parametric Pattern MVP</h3>
            <div class="field"><label>Military uniform type</label><select class="control" data-proposal-generation-template>${templates.map(template=>`<option value="${esc(template.id)}">${esc(template.name)}</option>`).join("")}</select></div>
            <div class="field"><label>Measurement profile</label><select class="control" data-proposal-generation-profile>${profiles.map(profile=>`<option value="${esc(profile.id)}">${esc(profile.name)}</option>`).join("")}</select></div>
            <div class="proposal-assumptions note">Rule-based generation only. Professional military accuracy is not claimed.</div>
            <div class="row"><button type="button" class="btn sm" data-proposal-preview>Preview geometry</button><button type="button" class="btn primary sm" data-generation-cancel hidden>Cancel generation</button><button type="button" class="btn primary sm" data-proposal-accept hidden>Accept & save</button></div>
            <div data-proposal-preview-output></div>
          </div>
        `);
        let draft=null;
        host.addEventListener("click",event=>{
          if(event.target.closest("[data-proposal-preview]")){
            const templateId=host.querySelector("[data-proposal-generation-template]").value;
            const profileId=host.querySelector("[data-proposal-generation-profile]").value;
            draft=window.PATNEX_PROPOSAL.generate(templateId,profileId);
            host.querySelector("[data-proposal-preview-output]").innerHTML=`<div class="proposal-preview">${window.PATNEX_PROPOSAL.preview(draft)}<div class="tiny muted">${draft.pieces.map(piece=>esc(piece.name)).join(" · ")}</div></div>`;
            host.querySelector("[data-generation-cancel]").hidden=false;
            host.querySelector("[data-proposal-accept]").hidden=false;
          }
          if(event.target.closest("[data-generation-cancel]")){
            draft=null;
            host.querySelector("[data-proposal-preview-output]").innerHTML="";
            host.querySelector("[data-generation-cancel]").hidden=true;
            host.querySelector("[data-proposal-accept]").hidden=true;
          }
          if(event.target.closest("[data-proposal-accept]")&&draft){
            if(acceptDraft(draft)){
              host.querySelector("[data-proposal-preview-output]").innerHTML='<div class="note">Generated editable reference geometry was saved to the active project. Validation results were regenerated.</div>';
              host.querySelector("[data-generation-cancel]").hidden=true;
              host.querySelector("[data-proposal-accept]").hidden=true;
              draft=null;
            }
          }
        });
      },150);
    }

    if(screen==="pattern-check"){
      setTimeout(()=>{
        const content=root.querySelector(".content");
        if(!content)return;
        const host=content.querySelector(".two")||content;
        host.insertAdjacentHTML("beforeend",`
          <section class="panel proposal-usability-panel"><div class="panel-hd"><h2>Usability Evaluation Support</h2><span class="badge warn">Real participants required</span></div>
          <div class="panel-bd">
            <div class="proposal-task-list">${["Create a military uniform project","Enter a measurement profile","Create or generate a pattern","Edit a pattern piece","Apply grading","Validate the pattern","Export a pattern"].map((task,index)=>`<label class="checkline"><input type="checkbox" data-usability-task="${index}"> ${esc(task)}</label>`).join("")}</div>
            <div class="field" style="margin-top:8px"><label>Observation or participant feedback</label><textarea class="control" data-usability-observation placeholder="Record only real participant observations or your platform-testing notes."></textarea></div>
            <div class="row" style="margin-top:8px"><button type="button" class="btn sm" data-usability-save>Save evaluation session</button><button type="button" class="btn sm" data-usability-export>Export JSON</button></div>
            <div class="tiny muted" style="margin-top:8px">Platform testing is not a substitute for target-user evaluation.</div>
          </div></section>
        `);
        host.addEventListener("click",event=>{
          if(event.target.closest("[data-usability-save],[data-usability-export]")){
            const tasks=[...host.querySelectorAll("[data-usability-task]")].map((input,index)=>({index,task:["Create a military uniform project","Enter a measurement profile","Create or generate a pattern","Edit a pattern piece","Apply grading","Validate the pattern","Export a pattern"][index],completed:input.checked}));
            const session={id:uid("USABILITY"),createdAt:new Date().toISOString(),projectId:window.PATNEX_PROJECTS?.getActiveId?.()||null,tasks,observations:host.querySelector("[data-usability-observation]").value.trim()};
            const sessions=loadJson(usabilityKey,[]);sessions.push(session);saveJson(usabilityKey,sessions);
            if(window.PATNEX_PROJECTS){const active=window.PATNEX_PROJECTS.activeProject();if(active){active.data ||= {};active.data[usabilityKey]=clone(sessions);window.PATNEX_PROJECTS.saveActiveProject();}}
            if(event.target.closest("[data-usability-export]")){
              const blob=new Blob([JSON.stringify(session,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=`patnex-usability-${session.id}.json`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
            }else{
              host.querySelector("[data-usability-observation]").setAttribute("placeholder","Evaluation session saved.");
            }
          }
        });
      },150);
    }
  });
})();
