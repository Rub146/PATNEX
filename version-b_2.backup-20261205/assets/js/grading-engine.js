(() => {
  const geometryKey="patnex-version-b-geometry-v1";
  const measurementKey="patnex-version-b-measurements-v1";
  const seamKey="patnex-version-b-seam-allowances-v1";
  const gradingKey="patnex-version-b-grading-v1";
  const ns="http://www.w3.org/2000/svg";

  document.addEventListener("DOMContentLoaded",()=>{
    const root=document.querySelector("[data-screen='pattern-editor']");
    if(!root)return;
    const canvas=root.querySelector("[data-editor-canvas]");
    const svg=canvas?.querySelector("svg");
    if(!canvas||!svg)return;

    let model=null;
    let activePieceId="FS-FR-01";
    let activeSize="M";
    let overlaySizes=new Set(["M"]);
    let selectedVertexId=null;
    let undoStack=[],redoStack=[];

    const clone=value=>JSON.parse(JSON.stringify(value));
    const defaultModel=()=>{
      const make=(id,name,coordinates)=>{const vertices=coordinates.map((p,i)=>({id:`V-${id}-${i+1}`,x:p[0],y:p[1],kind:"boundary"}));const edges=vertices.map((vertex,i)=>({id:`E-${id}-${i+1}`,from:vertex.id,to:vertices[(i+1)%vertices.length].id,type:"line"}));return{id,name,vertices,edges,closed:true,curves:[],measurements:[],metadata:{}}};
      return{version:2,pieces:[
        make("FS-FR-01","Front panel",[[320,168],[405,128],[595,128],[680,168],[650,273],[632,553],[368,553],[350,273]]),
        make("FS-BK-01","Back panel",[[325,168],[410,128],[590,128],[675,168],[645,273],[628,553],[372,553],[355,273]]),
        make("FS-SL-01","Two-piece sleeve",[[390,220],[540,220],[610,510],[470,550],[350,500]]),
        make("FS-AC-01","Pocket / collar set",[[420,300],[520,300],[520,390],[420,390]])
      ]};
    };
    const defaultProfile=()=>({
      id:"GRADE-FS-01",
      name:"Military field shirt size set",
      baseSize:"M",
      sizes:[
        {label:"S",order:1,visible:true},
        {label:"M",order:2,visible:true,base:true},
        {label:"L",order:3,visible:true},
        {label:"XL",order:4,visible:true}
      ],
      rules:{},
      activeSize:"M",
      overlaySizes:["M"],
      updatedAt:new Date().toISOString()
    });

    let profile=defaultProfile();
    try{
      const saved=JSON.parse(localStorage.getItem(gradingKey)||"null");
      if(saved?.id&&Array.isArray(saved.sizes)&&saved.rules)profile=saved;
      activeSize=profile.activeSize||profile.baseSize;
      overlaySizes=new Set(profile.overlaySizes||[profile.baseSize]);
    }catch(_){profile=defaultProfile();}
    try{
      const saved=JSON.parse(localStorage.getItem(geometryKey)||"null");
      if(saved?.pieces)model=saved;
      else model=defaultModel();
    }catch(_){model=defaultModel();}
    model.pieces.forEach(piece=>{
      piece.curves ||= [];
      piece.edges ||= [];
      profile.rules[piece.id] ||= {};
    });

    const piece=()=>model.pieces.find(item=>item.id===activePieceId)||model.pieces[0];
    const getVertex=(target,id)=>target.vertices.find(vertex=>vertex.id===id);
    const setStatus=message=>{
      const status=root.querySelector("[data-tool-status]");
      if(status)status.textContent=message;
    };
    const createSvg=(tag,attributes={})=>{
      const element=document.createElementNS(ns,tag);
      Object.entries(attributes).forEach(([key,value])=>element.setAttribute(key,String(value)));
      return element;
    };
    const persist=()=>{
      profile.activeSize=activeSize;
      profile.overlaySizes=Array.from(overlaySizes);
      profile.updatedAt=new Date().toISOString();
      localStorage.setItem(gradingKey,JSON.stringify(profile));
    };
    const cloneProfile=()=>clone(profile);
    const commit=(label,operation)=>{
      const before=cloneProfile();
      operation();
      undoStack.push({profile:before,label});
      if(undoStack.length>40)undoStack.shift();
      redoStack.length=0;
      persist();
      render();
      renderPanel();
    };
    const undo=()=>{
      if(!undoStack.length){setStatus("Nothing to undo.");return;}
      redoStack.push({profile:cloneProfile()});
      profile=undoStack.pop().profile;
      activeSize=profile.activeSize||profile.baseSize;
      overlaySizes=new Set(profile.overlaySizes||[profile.baseSize]);
      persist();render();renderPanel();setStatus("Grading change undone.");
    };
    const redo=()=>{
      if(!redoStack.length){setStatus("Nothing to redo.");return;}
      undoStack.push({profile:cloneProfile()});
      profile=redoStack.pop().profile;
      activeSize=profile.activeSize||profile.baseSize;
      overlaySizes=new Set(profile.overlaySizes||[profile.baseSize]);
      persist();render();renderPanel();setStatus("Grading change redone.");
    };

    let overlay=svg.querySelector("[data-grading-overlay]");
    if(!overlay){
      overlay=createSvg("g",{"data-grading-overlay":"true","pointer-events":"none"});
      svg.appendChild(overlay);
    }

    const validateProfile=()=>{
      const issues=[];
      if(!profile.name?.trim())issues.push("Size set name is required.");
      if(!profile.baseSize)issues.push("A base size is required.");
      if(!Array.isArray(profile.sizes)||profile.sizes.length<2)issues.push("A size set needs at least 2 sizes.");
      const labels=profile.sizes.map(size=>String(size.label).trim());
      if(labels.some(label=>!label))issues.push("Size labels cannot be empty.");
      if(new Set(labels).size!==labels.length)issues.push("Duplicate size labels detected.");
      if(!profile.sizes.some(size=>size.label===profile.baseSize))issues.push("Base size is missing from the size set.");
      return issues;
    };

    const derivedPiece=(target,sizeLabel)=>{
      if(sizeLabel===profile.baseSize)return clone(target);
      const rules=profile.rules[target.id]||{};
      const derived=clone(target);
      derived.id=`${target.id}-${sizeLabel}`;
      derived.name=`${target.name} · ${sizeLabel}`;
      derived.vertices=target.vertices.map(vertex=>{
        const rule=rules[vertex.id]?.[sizeLabel];
        const dx=rule?.dx && Number.isFinite(Number(rule.dx))?Number(rule.dx):0;
        const dy=rule?.dy && Number.isFinite(Number(rule.dy))?Number(rule.dy):0;
        return{...clone(vertex),id:`${vertex.id}-${sizeLabel}`,x:vertex.x+dx,y:vertex.y+dy};
      });
      const vertexMap=new Map(target.vertices.map((vertex,index)=>[vertex.id,derived.vertices[index].id]));
      derived.edges=(target.edges||[]).map(edge=>({
        ...clone(edge),
        id:`${edge.id}-${sizeLabel}`,
        from:vertexMap.get(edge.from)||`${edge.from}-${sizeLabel}`,
        to:vertexMap.get(edge.to)||`${edge.to}-${sizeLabel}`
      }));
      derived.curves=(target.curves||[]).map(curve=>({
        ...clone(curve),
        id:`${curve.id}-${sizeLabel}`,
        startVertexId:vertexMap.get(curve.startVertexId)||`${curve.startVertexId}-${sizeLabel}`,
        controlVertexId:vertexMap.get(curve.controlVertexId)||`${curve.controlVertexId}-${sizeLabel}`,
        endVertexId:vertexMap.get(curve.endVertexId)||`${curve.endVertexId}-${sizeLabel}`
      }));
      derived.metadata={...(target.metadata||{}),gradedSize:sizeLabel,baseSize:profile.baseSize};
      return derived;
    };

    const ruleValue=(vertexId,sizeLabel,key)=>{
      const value=profile.rules[activePieceId]?.[vertexId]?.[sizeLabel]?.[key];
      if(typeof value!=="number"||!Number.isFinite(value))return 0;
      const cal=getCalibration();
      if(!cal?.scaleMmPerModelUnit)return 0;
      const mm=value*cal.scaleMmPerModelUnit;
      return Number(mm.toFixed(3));
    };

    const getCalibration=()=>{
      try{
        const measurementSaved=JSON.parse(localStorage.getItem(measurementKey)||"null");
        if(measurementSaved?.calibration?.scaleMmPerModelUnit>0)return measurementSaved.calibration;
      }catch(_){}
      try{
        const geometrySaved=JSON.parse(localStorage.getItem(geometryKey)||"null");
        if(geometrySaved?.calibration?.scaleMmPerModelUnit>0)return geometrySaved.calibration;
      }catch(_){}
      return null;
    };
    const mmToModel=(mm)=>getCalibration()?.scaleMmPerModelUnit>0?mm/getCalibration().scaleMmPerModelUnit:null;

    const derivedDisplayUnit=()=>{
      try{
        const measurementSaved=JSON.parse(localStorage.getItem(measurementKey)||"null");
        return measurementSaved?.measurementPreferences?.displayUnit||"mm";
      }catch(_){return "mm";}
    };
    const fromDerivedPhysical=(mm)=>{
      const unit=derivedDisplayUnit();
      if(unit==="cm")return (mm/10).toFixed(2);
      if(unit==="in")return (mm/25.4).toFixed(3);
      return mm.toFixed(1);
    };

    const syncDerivedSeamAllowance=(targetSize)=>{
      try{
        const saved=JSON.parse(localStorage.getItem(seamKey)||"null");
        const configs=saved?.configs||{};
        const target=piece();
        const config=configs[target.id];
        if(!config)return;
        const derivedConfigs=clone(configs);
        const perSizeKey=`${target.id}-${targetSize}`;
        derivedConfigs[perSizeKey]={
          enabled:config.enabled,
          defaultAmountMm:config.defaultAmountMm,
          edgeOverrides:clone(config.edgeOverrides||{}),
          joinStyle:config.joinStyle||"miter",
          visible:config.visible!==false,
          knownEdgeIds:(target.edges||[]).map(edge=>`${edge.id}-${targetSize}`)
        };
        localStorage.setItem(seamKey,JSON.stringify({...saved,configs:derivedConfigs}));
      }catch(_){}
    };

    const validateDerived=(target,derived)=>{
      const issues=[];
      if(!derived||derived.vertices.length<3)issues.push("Derived size needs at least 3 vertices.");
      const ids=new Set(derived.vertices.map(vertex=>vertex.id));
      if(ids.size!==derived.vertices.length)issues.push("Derived vertex IDs are duplicate or inconsistent.");
      derived.vertices.forEach(vertex=>{
        if(!Number.isFinite(vertex.x)||!Number.isFinite(vertex.y))issues.push(`Derived vertex ${vertex.id} has invalid coordinates.`);
      });
      for(let index=0;index<derived.vertices.length;index++){
        const from=derived.vertices[index],to=derived.vertices[(index+1)%derived.vertices.length];
        if(Math.hypot(to.x-from.x,to.y-from.y)<0.001)issues.push(`Derived edge ${index+1} is degenerate.`);
      }
      if(!target.closed)issues.push("Open base boundary: perimeter is unavailable.");
      derived.curves.forEach(curve=>{
        if(!ids.has(curve.startVertexId)||!ids.has(curve.controlVertexId)||!ids.has(curve.endVertexId))issues.push(`Derived curve ${curve.id} has invalid vertex references.`);
      });
      return issues;
    };

    const modelDistance=(from,to)=>Math.hypot(to.x-from.x,to.y-from.y);
    const quadraticLength=(derived,curve)=>{
      const start=derived.vertices.find(vertex=>vertex.id===curve.startVertexId);
      const control=derived.vertices.find(vertex=>vertex.id===curve.controlVertexId);
      const end=derived.vertices.find(vertex=>vertex.id===curve.endVertexId);
      if(!start||!control||!end)return null;
      let length=0,last={x:start.x,y:start.y};
      for(let index=1;index<=24;index++){
        const t=index/24,mt=1-t;
        const point={x:mt*mt*start.x+2*mt*t*control.x+t*t*end.x,y:mt*mt*start.y+2*mt*t*control.y+t*t*end.y};
        length+=Math.hypot(point.x-last.x,point.y-last.y);
        last=point;
      }
      return length;
    };
    const derivedMeasurements=(base,derived)=>{
      const cal=getCalibration();
      const mmScale=cal?.scaleMmPerModelUnit||null;
      const convertModel=modelValue=>mmScale?modelValue*mmScale:null;
      const pointMeasurements=[];
      (base.measurements||[]).filter(definition=>definition.type==="distance"&&definition.vertexIds?.length===2).forEach(definition=>{
        const baseFrom=base.vertices.find(vertex=>vertex.id===definition.vertexIds[0]);
        const baseTo=base.vertices.find(vertex=>vertex.id===definition.vertexIds[1]);
        if(!baseFrom||!baseTo)return;
        const derivedFrom=derived.vertices.find(vertex=>vertex.id===baseFrom.id)||derived.vertices.find(vertex=>vertex.id===`${baseFrom.id}-${derived.metadata.gradedSize}`);
        const derivedTo=derived.vertices.find(vertex=>vertex.id===baseTo.id)||derived.vertices.find(vertex=>vertex.id===`${baseTo.id}-${derived.metadata.gradedSize}`);
        if(derivedFrom&&derivedTo)pointMeasurements.push({id:definition.id,name:definition.name||"Point distance",type:"distance",modelValue:modelDistance(derivedFrom,derivedTo),physicalMm:convertModel(modelDistance(derivedFrom,derivedTo))});
      });
      const boundary=derived.vertices.filter(vertex=>vertex.kind==="boundary");
      let perimeter=null;
      if(derived.closed&&boundary.length>=3){
        perimeter=0;
        for(let index=0;index<boundary.length;index++){
          const from=boundary[index],to=boundary[(index+1)%boundary.length];
          const edge=derived.edges.find(item=>(item.from===from.id&&item.to===to.id)||(item.to===from.id&&item.from===to.id));
          const curve=derived.curves.find(item=>(item.startVertexId===from.id&&item.endVertexId===to.id)||(item.endVertexId===from.id&&item.startVertexId===to.id));
          if(curve){perimeter+=quadraticLength(derived,curve)||0;continue;}
          perimeter+=edge?modelDistance(getVertex(derived,edge.from),getVertex(derived,edge.to)):modelDistance(from,to);
        }
      }
      const edgeMeasurements=(derived.edges||[]).map(edge=>{
        const from=getVertex(derived,edge.from),to=getVertex(derived,edge.to);
        const curve=derived.curves.find(item=>(item.startVertexId===edge.from&&item.endVertexId===edge.to)||(item.endVertexId===edge.from&&item.startVertexId===edge.to));
        const modelValue=curve?quadraticLength(derived,curve):from&&to?modelDistance(from,to):null;
        return{id:edge.id,type:curve?"curve":"edge",modelValue,physicalMm:modelValue===null?null:convertModel(modelValue)};
      });
      return{pointMeasurements,edgeMeasurements,perimeterModel:perimeter,perimeterMm:perimeter===null?null:convertModel(perimeter)};
    };

    const injectUI=()=>{
      const rail=root.querySelector(".tool-rail");
      rail?.insertAdjacentHTML("beforeend",`
        <span class="tool-divider"></span>
        <button type="button" class="tool" data-grade-tool="rule" title="Edit grading rule">DX/DY</button>
      `);
      const workbar=root.querySelector(".workbar");
      workbar?.insertAdjacentHTML("beforeend",`
        <button type="button" class="btn sm" data-grade-action="regenerate">Regenerate</button>
        <button type="button" class="btn sm" data-grade-action="undo">Undo grade</button>
        <button type="button" class="btn sm" data-grade-action="redo">Redo grade</button>
      `);
      const inspector=root.querySelector(".properties");
      inspector?.insertAdjacentHTML("beforeend",`
        <div class="prop-group grading-panel">
          <div class="between"><h3>Size grading</h3><span class="badge" data-grading-status>Profile ready</span></div>
          <div class="field" style="margin-top:8px"><label for="grading-profile-name">Size set name</label><input id="grading-profile-name" class="control" data-grading-name></div>
          <div class="two" style="margin-top:8px">
            <div class="field"><label for="grading-base-size">Base size</label><select id="grading-base-size" class="control" data-grading-base></select></div>
            <div class="field"><label for="grading-active-size">Active size</label><select id="grading-active-size" class="control" data-grading-active></select></div>
          </div>
          <div class="chip-row" data-grading-size-list style="margin-top:8px"></div>
          <div class="row" style="margin-top:8px">
            <input class="control" style="max-width:110px" placeholder="Add size" aria-label="New size label" data-grading-new-size>
            <button type="button" class="btn sm" data-grade-action="add-size">Add size</button>
          </div>
          <p class="tiny muted" data-grading-validation style="margin-top:8px"></p>
        </div>
        <div class="prop-group">
          <h3>Grading rule</h3>
          <div class="prop-row"><span>Vertex</span><b data-grade-vertex>None</b></div>
          <div class="prop-row"><span>Rule unit</span><b data-grade-unit>mm · calibration required</b></div>
          <div class="two" style="margin-top:8px">
            <div class="field"><label for="grade-dx">DX</label><input id="grade-dx" class="control" type="number" step="0.1" value="0" data-grade-dx></div>
            <div class="field"><label for="grade-dy">DY</label><input id="grade-dy" class="control" type="number" step="0.1" value="0" data-grade-dy></div>
          </div>
          <div class="field" style="margin-top:8px"><label for="grade-target-size">Target size</label><select id="grade-target-size" class="control" data-grade-target></select></div>
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn sm" data-grade-action="apply-rule">Apply rule</button>
            <button type="button" class="btn sm" data-grade-action="remove-rule">Remove</button>
            <button type="button" class="btn sm" data-grade-action="reset-rule">Reset</button>
          </div>
        </div>
        <div class="prop-group">
          <h3>Overlay sizes</h3>
          <div class="chip-row" data-grading-overlay-list></div>
        </div>
        <div class="prop-group">
          <h3>Derived size results</h3>
          <div class="prop-row"><span>Active size</span><b data-derived-active>${activeSize}</b></div>
          <div class="prop-row"><span>Perimeter</span><b data-derived-perimeter>—</b></div>
          <div class="prop-row"><span>Point / edge values</span><b data-derived-measurements>—</b></div>
          <div class="tiny muted" data-derived-validation style="margin-top:8px">Generated size validation pending.</div>
        </div>
      `);
    };
    injectUI();

    let gradingOverlay=svg.querySelector("[data-grading-overlay]");
    if(!gradingOverlay){
      gradingOverlay=createSvg("g",{"data-grading-overlay":"true","pointer-events":"none"});
      svg.appendChild(gradingOverlay);
    }

    const renderGradingOverlay=()=>{
      gradingOverlay.replaceChildren();
      const target=piece();
      if(!target||!overlaySizes.size)return;
      const colors=new Map([[profile.baseSize,"#e77958"],["S","#a6a2a0"],["M","#e77958"],["L","#8ab0a2"],["XL","#c8a2d8"]]);
      let colorIndex=0;
      Array.from(overlaySizes).forEach(sizeLabel=>{
        const derived=derivedPiece(target,sizeLabel);
        if(!derived.vertices.length)return;
        const vertices=derived.vertices.filter(vertex=>vertex.kind==="boundary");
        if(vertices.length<2)return;
        const d=`M ${vertices.map(vertex=>`${vertex.x} ${vertex.y}`).join(" L ")} Z`;
        const color=colors.get(sizeLabel)||["#a6a2a0","#8ab0a2","#c8a2d8","#d3bd72"][colorIndex++%4];
        const outline=createSvg("path",{d,class:sizeLabel===profile.baseSize?"grading-base-outline":"grading-derived-outline",stroke:color,"data-overlay-size":sizeLabel});
        gradingOverlay.appendChild(outline);
        if(sizeLabel===activeSize){
          derived.vertices.forEach(vertex=>{
            const rule=profile.rules[target.id]?.[vertex.id.split("-")[0]]?.[sizeLabel];
            gradingOverlay.appendChild(createSvg("circle",{cx:vertex.x,cy:vertex.y,r:4,class:"grading-point",stroke:color}));
          });
        }
      });
    };

    const render=()=>{
      renderGradingOverlay();
      renderPanel();
    };

    const renderPanel=()=>{
      const issues=validateProfile();
      const calibration=getCalibration();
      if(!calibration)issues.push("Calibrated physical DX/DY is unavailable.");
      root.querySelector("[data-grading-status]").textContent=issues.length?"Needs review":"Profile ready";
      root.querySelector("[data-grading-validation]").textContent=issues.length?issues.join(" "):"All size labels and base-size references are valid.";
      root.querySelector("[data-grading-name]").value=profile.name;
      const base=root.querySelector("[data-grading-base]");
      const active=root.querySelector("[data-grading-active]");
      const target=root.querySelector("[data-grade-target]");
      [base,active,target].forEach(select=>{
        select.innerHTML=profile.sizes.slice().sort((a,b)=>a.order-b.order).map(size=>`<option value="${size.label}">${size.label}</option>`).join("");
      });
      base.value=profile.baseSize;
      active.value=activeSize;
      if(!profile.sizes.some(size=>size.label===active.value)){active.value=profile.baseSize;}
      target.value=profile.sizes.find(size=>size.label!==profile.baseSize)?.label||profile.baseSize;

      const sizeList=root.querySelector("[data-grading-size-list]");
      sizeList.innerHTML=profile.sizes.slice().sort((a,b)=>a.order-b.order).map(size=>`
        <span class="grading-size-item"><button type="button" class="chip ${size.label===activeSize?"active":""}" data-grade-size="${size.label}">${size.label}${size.label===profile.baseSize?" · Base":""}</button><button type="button" class="btn sm" data-grade-size-rename="${size.label}" title="Rename size">R</button><button type="button" class="btn sm" data-grade-size-up="${size.label}" title="Move size earlier">↑</button><button type="button" class="btn sm" data-grade-size-down="${size.label}" title="Move size later">↓</button><button type="button" class="btn sm" data-grade-size-remove="${size.label}" title="Remove size" ${size.label===profile.baseSize?"disabled":""}>×</button></span>
      `).join("");
      const overlayList=root.querySelector("[data-grading-overlay-list]");
      overlayList.innerHTML=profile.sizes.slice().sort((a,b)=>a.order-b.order).map(size=>`
        <label class="checkline"><input type="checkbox" data-overlay-size-toggle="${size.label}" ${overlaySizes.has(size.label)?"checked":""}> ${size.label}</label>
      `).join("");

      const vertexOutput=root.querySelector("[data-grade-vertex]");
      if(selectedVertexId){
        const current=piece().vertices.find(vertex=>vertex.id===selectedVertexId);
        vertexOutput.textContent=current?`${current.id} · ${current.x.toFixed(1)}, ${current.y.toFixed(1)}`:"None";
      }else{
        vertexOutput.textContent="None";
      }
      if(selectedVertexId){
        const targetSize=target.value;
        root.querySelector("[data-grade-dx]").value=String(ruleValue(selectedVertexId,targetSize,"dx"));
        root.querySelector("[data-grade-dy]").value=String(ruleValue(selectedVertexId,targetSize,"dy"));
      }
      const unitIndicator=root.querySelector("[data-grade-unit]");
      const cal=getCalibration();
      if(unitIndicator)unitIndicator.textContent=cal?`mm · ${cal.scaleMmPerModelUnit.toFixed(6)} mm/model unit`:"Physical mm unavailable";

      const targetPiece=piece();
      const derived=derivedPiece(targetPiece,activeSize);
      const derivedIssues=validateDerived(targetPiece,derived);
      const measurements=derivedMeasurements(targetPiece,derived);
      root.querySelector("[data-derived-active]").textContent=activeSize;
      root.querySelector("[data-derived-perimeter]").textContent=measurements.perimeterMm===null?"Unavailable":`${fromDerivedPhysical(measurements.perimeterMm)} ${derivedDisplayUnit()}`;
      root.querySelector("[data-derived-measurements]").textContent=measurements.edgeMeasurements.filter(item=>item.modelValue!==null).length
        ?`${measurements.edgeMeasurements.filter(item=>item.modelValue!==null).length} edge values`
        :"No derived edge values";
      root.querySelector("[data-derived-validation]").textContent=derivedIssues.length?derivedIssues.join(" "):"Derived geometry validation passed.";
    };

    root.querySelector("[data-grading-name]").addEventListener("change",event=>{
      if(!event.target.value.trim()){setStatus("Size set name cannot be empty.");renderPanel();return;}
      commit("Rename grading profile",()=>{profile.name=event.target.value.trim();});
    });
    root.querySelector("[data-grading-base]").addEventListener("change",event=>{
      const label=event.target.value;
      commit("Change base size",()=>{profile.baseSize=label;activeSize=label;});
    });
    root.querySelector("[data-grading-active]").addEventListener("change",event=>{
      activeSize=event.target.value;
      syncDerivedSeamAllowance(activeSize);
      persist();
      setStatus(`Active size changed to ${activeSize}.`);
      render();
    });
    root.querySelector("[data-grade-action='add-size']").addEventListener("click",()=>{
      const input=root.querySelector("[data-grading-new-size]");
      const label=input.value.trim();
      if(!label||profile.sizes.some(size=>size.label===label)){setStatus("Size label is empty or duplicate.");return;}
      commit("Add size",()=>{
        profile.sizes.push({label,order:profile.sizes.length+1,visible:true});
      });
      input.value="";
      setStatus(`Size ${label} added.`);
    });
    root.querySelector("[data-grade-action='apply-rule']").addEventListener("click",()=>{
      if(!selectedVertexId){setStatus("Select a vertex before applying a grading rule.");return;}
      const dxInput=Number(root.querySelector("[data-grade-dx]").value);
      const dyInput=Number(root.querySelector("[data-grade-dy]").value);
      const targetSize=root.querySelector("[data-grade-target]").value;
      if(!Number.isFinite(dxInput)||!Number.isFinite(dyInput)){setStatus("DX and DY must be finite numbers.");return;}
      if(!profile.sizes.some(size=>size.label===targetSize)){setStatus("Target size is invalid.");return;}
      const cal=getCalibration();
      if(!cal?.scaleMmPerModelUnit){setStatus("Physical DX/DY requires project calibration.");return;}
      const modelPerMm=1/cal.scaleMmPerModelUnit;
      const dx=dxInput*modelPerMm;
      const dy=dyInput*modelPerMm;
      commit("Apply grading rule",()=>{
        profile.rules[activePieceId] ||= {};
        profile.rules[activePieceId][selectedVertexId] ||= {};
        profile.rules[activePieceId][selectedVertexId][targetSize]={dx,dy,baseSize:profile.baseSize};
      });
      syncDerivedSeamAllowance(targetSize);
      setStatus(`Grading rule set for ${targetSize}: DX ${dx}, DY ${dy}.`);
    });
    root.querySelector("[data-grade-action='remove-rule']").addEventListener("click",()=>{
      if(!selectedVertexId){setStatus("Select a vertex first.");return;}
      const targetSize=root.querySelector("[data-grade-target]").value;
      commit("Remove grading rule",()=>{
        delete profile.rules[activePieceId]?.[selectedVertexId]?.[targetSize];
      });
      setStatus("Grading rule removed.");
    });
    root.querySelector("[data-grade-action='reset-rule']").addEventListener("click",()=>{
      root.querySelector("[data-grade-dx]").value="0";
      root.querySelector("[data-grade-dy]").value="0";
      setStatus("Rule inputs reset to zero.");
    });
    root.querySelector("[data-grade-action='regenerate']").addEventListener("click",()=>{
      persist();
      profile.sizes.forEach(size=>syncDerivedSeamAllowance(size.label));
      render();
      setStatus("Derived sizes regenerated from the base geometry.");
    });
    root.querySelector("[data-grade-action='undo']").addEventListener("click",undo);
    root.querySelector("[data-grade-action='redo']").addEventListener("click",redo);

    root.addEventListener("click",event=>{
      const sizeButton=event.target.closest?.("[data-grade-size]");
      if(sizeButton){
        activeSize=sizeButton.dataset.gradeSize;
        persist();
        setStatus(`Active size switched to ${activeSize}.`);
        render();
      }
      const rename=event.target.closest?.("[data-grade-size-rename]");
      if(rename){
        const oldLabel=rename.dataset.gradeSizeRename;
        if(oldLabel===profile.baseSize){setStatus("The base size label cannot be renamed here.");return;}
        const newLabel=prompt("New size label",oldLabel)?.trim();
        if(!newLabel||newLabel===oldLabel||profile.sizes.some(size=>size.label===newLabel)){setStatus("Invalid or duplicate size label.");return;}
        commit("Rename size",()=>{
          profile.sizes.forEach(size=>{if(size.label===oldLabel)size.label=newLabel;});
          Object.values(profile.rules).forEach(pieceRules=>{
            Object.values(pieceRules).forEach(vertexRules=>{
              if(vertexRules[oldLabel]){vertexRules[newLabel]=vertexRules[oldLabel];delete vertexRules[oldLabel];}
            });
          });
          if(activeSize===oldLabel)activeSize=newLabel;
          if(overlaySizes.has(oldLabel)){overlaySizes.delete(oldLabel);overlaySizes.add(newLabel);}
        });
        setStatus(`Size renamed ${oldLabel} → ${newLabel}.`);
      }
      const remove=event.target.closest?.("[data-grade-size-remove]");
      if(remove){
        const label=remove.dataset.gradeSizeRemove;
        if(label===profile.baseSize){setStatus("The base size cannot be removed.");return;}
        if(!confirm(`Remove size ${label}?`))return;
        commit("Remove size",()=>{
          profile.sizes=profile.sizes.filter(size=>size.label!==label);
          Object.values(profile.rules).forEach(pieceRules=>{
            Object.values(pieceRules).forEach(vertexRules=>delete vertexRules[label]);
          });
          overlaySizes.delete(label);
          if(activeSize===label)activeSize=profile.baseSize;
        });
        setStatus(`Size ${label} removed.`);
      }
      const up=event.target.closest?.("[data-grade-size-up]");
      if(up){
        const label=up.dataset.gradeSizeUp;
        commit("Reorder size",()=>{
          profile.sizes.sort((a,b)=>a.order-b.order);
          const index=profile.sizes.findIndex(size=>size.label===label);
          if(index>0){[profile.sizes[index-1].order,profile.sizes[index].order]=[profile.sizes[index].order,profile.sizes[index-1].order];profile.sizes.sort((a,b)=>a.order-b.order);}
        });
      }
      const down=event.target.closest?.("[data-grade-size-down]");
      if(down){
        const label=down.dataset.gradeSizeDown;
        commit("Reorder size",()=>{
          profile.sizes.sort((a,b)=>a.order-b.order);
          const index=profile.sizes.findIndex(size=>size.label===label);
          if(index>=0&&index<profile.sizes.length-1){[profile.sizes[index].order,profile.sizes[index+1].order]=[profile.sizes[index+1].order,profile.sizes[index].order];profile.sizes.sort((a,b)=>a.order-b.order);}
        });
      }
    });
    root.addEventListener("change",event=>{
      const toggle=event.target.closest?.("[data-overlay-size-toggle]");
      if(toggle){
        if(event.target.checked)overlaySizes.add(toggle.dataset.overlaySizeToggle);
        else overlaySizes.delete(toggle.dataset.overlaySizeToggle);
        persist();
        render();
      }
      if(event.target.matches("[data-grade-target]")&&selectedVertexId){
        const size=event.target.value;
        root.querySelector("[data-grade-dx]").value=String(ruleValue(selectedVertexId,size,"dx"));
        root.querySelector("[data-grade-dy]").value=String(ruleValue(selectedVertexId,size,"dy"));
      }
    });

    root.querySelectorAll("[data-piece-select]").forEach(button=>{
      button.addEventListener("click",()=>{
        activePieceId=button.dataset.pieceId;
        selectedVertexId=null;
        render();
      });
    });
    svg.addEventListener("pointerdown",event=>{
      const vertexElement=event.target.closest?.("[data-vertex-id]");
      if(!vertexElement)return;
      selectedVertexId=vertexElement.dataset.vertexId;
      setStatus(`Selected grading vertex ${selectedVertexId}.`);
      renderPanel();
    },true);

    root.addEventListener("keydown",event=>{
      const editable=event.target.matches("input, textarea, select, [contenteditable='true']");
      if(editable)return;
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"&&!event.shiftKey){event.preventDefault();undo();}
      if((event.ctrlKey||event.metaKey)&&((event.key.toLowerCase()==="y")||(event.shiftKey&&event.key.toLowerCase()==="z"))){event.preventDefault();redo();}
    });

    let lastGeometrySignature="";
    setInterval(()=>{
      try{
        const saved=JSON.parse(localStorage.getItem(geometryKey)||"null");
        if(saved?.pieces){
          const signature=JSON.stringify(saved.pieces);
          if(signature!==lastGeometrySignature){
            lastGeometrySignature=signature;
            model=saved;
            model.pieces.forEach(target=>{profile.rules[target.id] ||= {};});
            render();
          }
        }
      }catch(_){}
    },500);

    persist();
    render();
  });
})();
