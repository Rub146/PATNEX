(() => {
  const storageKey = "patnex-version-b-geometry-v1";
  const measurementStateKey = "patnex-version-b-measurements-v1";
  const ns = "http://www.w3.org/2000/svg";

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector("[data-screen='pattern-editor']");
    if (!root) return;
    const canvas = root.querySelector("[data-editor-canvas]");
    const svg = canvas?.querySelector("svg");
    if (!canvas || !svg) return;

    let model=null, activePieceId="FS-FR-01", displayUnit="cm";
    let measurementMode=null, selectedVertices=[], calibrationVertices=[];
    let overlayVisible=true, measurementDefinitions=[], constraints=[], calibration=null;
    let idSequence=1000;
    const undoStack=[], redoStack=[];

    const clone=value=>JSON.parse(JSON.stringify(value));
    const activePiece=()=>model?.pieces.find(piece=>piece.id===activePieceId)||model?.pieces[0];
    const getVertex=(piece,id)=>piece?.vertices.find(vertex=>vertex.id===id);
    const setStatus=message=>{
      const status=root.querySelector("[data-tool-status]");
      if(status)status.textContent=message;
    };
    const convertMm=(value,unit)=>unit==="mm"?value:unit==="cm"?value*10:value*25.4;
    const fromMm=(value,unit)=>unit==="mm"?value:unit==="cm"?value/10:value/25.4;
    const format=(mm)=>`${fromMm(mm,displayUnit).toFixed(displayUnit==="mm"?1:displayUnit==="cm"?2:3)} ${displayUnit}`;
    const modelDistance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
    const toPhysicalMm=modelUnits=>{
      if(!calibration?.scaleMmPerModelUnit||calibration.scaleMmPerModelUnit<=0)return null;
      return modelUnits*calibration.scaleMmPerModelUnit;
    };
    const formatPhysical=modelUnits=>{
      const mm=toPhysicalMm(modelUnits);
      return mm===null?`${modelUnits.toFixed(1)} model units`:format(mm);
    };

    const quadraticLength=(curve,piece)=>{
      const start=getVertex(piece,curve.startVertexId);
      const control=getVertex(piece,curve.controlVertexId);
      const end=getVertex(piece,curve.endVertexId);
      if(!start||!control||!end)return null;
      let length=0,last={x:start.x,y:start.y};
      for(let index=1;index<=24;index++){
        const t=index/24,mt=1-t;
        const point={
          x:mt*mt*start.x+2*mt*t*control.x+t*t*end.x,
          y:mt*mt*start.y+2*mt*t*control.y+t*t*end.y
        };
        length+=Math.hypot(point.x-last.x,point.y-last.y);
        last=point;
      }
      return length;
    };
    const edgeLength=(edge,piece)=>{
      if(edge.type==="curve"){
        const curve=piece.curves.find(item=>item.startVertexId===edge.from&&item.endVertexId===edge.to);
        if(curve)return quadraticLength(curve,piece);
      }
      const from=getVertex(piece,edge.from),to=getVertex(piece,edge.to);
      return from&&to?modelDistance(from,to):null;
    };
    const boundaryDistance=piece=>{
      const boundary=piece.vertices.filter(vertex=>vertex.kind==="boundary");
      if(!boundary.length||(piece.closed&&boundary.length<3)||(!piece.closed&&boundary.length<2))return null;
      let length=0;
      const count=piece.closed?boundary.length:boundary.length-1;
      for(let index=0;index<count;index++){
        const from=boundary[index],to=boundary[(index+1)%boundary.length];
        const edge=piece.edges.find(item=>
          (item.from===from.id&&item.to===to.id)||(item.to===from.id&&item.from===to.id));
        const value=edge?edgeLength(edge,piece):modelDistance(from,to);
        if(value===null)return null;
        length+=value;
      }
      return length;
    };

    const load=()=>{
      try{
        const saved=localStorage.getItem(storageKey);
        if(saved){
          const parsed=JSON.parse(saved);
          if(parsed?.pieces)model=parsed;
        }
        if(!model){
          const makePiece=(id,name,coordinates)=>{
            const vertices=coordinates.map((point,index)=>({id:`V-${id}-${index+1}`,x:point[0],y:point[1],kind:"boundary"}));
            const edges=vertices.map((vertex,index)=>({id:`E-${id}-${index+1}`,from:vertex.id,to:vertices[(index+1)%vertices.length].id,type:"line"}));
            return {id,name,closed:true,vertices,edges,curves:[],measurements:[]};
          };
          model={version:2,pieces:[
            makePiece("FS-FR-01","Front panel",[[320,168],[405,128],[595,128],[680,168],[650,273],[632,553],[368,553],[350,273]]),
            makePiece("FS-BK-01","Back panel",[[325,168],[410,128],[590,128],[675,168],[645,273],[628,553],[372,553],[355,273]]),
            makePiece("FS-SL-01","Two-piece sleeve",[[390,220],[540,220],[610,510],[470,550],[350,500]]),
            makePiece("FS-AC-01","Pocket / collar set",[[420,300],[520,300],[520,390],[420,390]])
          ],measurements:[],constraints:[],calibration:null,measurementPreferences:{displayUnit:"cm",overlayVisible:true}};
        }
        measurementDefinitions=model.measurements||[];
        constraints=model.constraints||[];
        calibration=model.calibration||null;
        const preferences=model.measurementPreferences;
        if(preferences){
          displayUnit=preferences.displayUnit||"cm";
          overlayVisible=preferences.overlayVisible!==false;
        }
        const stateSaved=localStorage.getItem(measurementStateKey);
        if(stateSaved){
          const state=JSON.parse(stateSaved);
          measurementDefinitions=state.measurements||measurementDefinitions;
          constraints=state.constraints||constraints;
          calibration=state.calibration||calibration;
          displayUnit=state.displayUnit||displayUnit;
          overlayVisible=state.overlayVisible!==false;
        }
      }catch(_){}
    };
    const persist=()=>{
      if(!model)return;
      model.measurements=measurementDefinitions;
      model.constraints=constraints;
      model.calibration=calibration;
      model.measurementPreferences={displayUnit,overlayVisible};
      localStorage.setItem(storageKey,JSON.stringify(model));
      localStorage.setItem(measurementStateKey,JSON.stringify({
        measurements:measurementDefinitions,
        constraints,
        calibration,
        displayUnit,
        overlayVisible
      }));
    };

    load();
    if(!model)return;

    const createSvg=(tag,attributes={})=>{
      const element=document.createElementNS(ns,tag);
      Object.entries(attributes).forEach(([key,value])=>element.setAttribute(key,String(value)));
      return element;
    };
    let overlayGroup=svg.querySelector("[data-measurement-overlay]");
    if(!overlayGroup){
      overlayGroup=createSvg("g",{"data-measurement-overlay":"true","pointer-events":"none"});
      svg.appendChild(overlayGroup);
    }

    const injectUI=()=>{
      const rail=root.querySelector(".tool-rail");
      rail?.insertAdjacentHTML("beforeend",`
        <span class="tool-divider"></span>
        <button type="button" class="tool" data-measure-tool="distance" title="Measure distance">↔</button>
        <button type="button" class="tool" data-measure-tool="calibrate" title="Calibrate project scale">CAL</button>
        <button type="button" class="tool" data-measure-tool="constraint" title="Create target constraint">≠</button>
      `);
      const inspector=root.querySelector(".properties");
      inspector?.insertAdjacentHTML("beforeend",`
        <div class="prop-group measurement-panel">
          <div class="between"><h3>Measurements</h3><span class="badge" data-calibration-status>Uncalibrated</span></div>
          <div class="field" style="margin-top:8px">
            <label for="measurement-display-unit">Display unit</label>
            <select id="measurement-display-unit" class="control" data-display-unit>
              <option value="mm">Millimeters (mm)</option>
              <option value="cm">Centimeters (cm)</option>
              <option value="in">Inches (in)</option>
            </select>
          </div>
          <div class="prop-row"><span>Perimeter</span><b data-piece-perimeter>—</b></div>
          <div class="prop-row"><span>Boundary length</span><b data-boundary-length>—</b></div>
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn sm" data-overlay-toggle>Hide overlays</button>
            <button type="button" class="btn sm" data-overlay-clear>Clear</button>
          </div>
          <div class="calibration-box">
            <div class="tiny muted" data-calibration-summary>Project calibration is not set.</div>
            <div class="field" style="margin-top:7px">
              <label for="calibration-distance">Reference distance</label>
              <div class="row">
                <input id="calibration-distance" class="control" type="number" min="0.001" step="0.001" data-calibration-distance>
                <select class="control" style="width:86px" data-calibration-unit>
                  <option value="mm">mm</option><option value="cm" selected>cm</option><option value="in">in</option>
                </select>
              </div>
            </div>
            <div class="row" style="margin-top:7px">
              <button type="button" class="btn sm" data-calibration-confirm>Confirm</button>
              <button type="button" class="btn sm" data-calibration-remove>Remove</button>
            </div>
          </div>
        </div>
        <div class="prop-group">
          <h3>Measurement definitions</h3>
          <div class="measurement-list" data-measurement-list></div>
          <button type="button" class="btn sm" data-create-measurement>Create from selection</button>
        </div>
        <div class="prop-group">
          <h3>Target constraints</h3>
          <div class="measurement-list" data-constraint-list></div>
          <div class="field" style="margin-top:7px">
            <label for="constraint-target">Target distance</label>
            <div class="row">
              <input id="constraint-target" class="control" type="number" min="0.001" step="0.001" data-constraint-target>
              <select class="control" style="width:86px" data-constraint-unit>
                <option value="mm">mm</option><option value="cm" selected>cm</option><option value="in">in</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn sm" style="margin-top:7px" data-create-constraint>Create constraint</button>
        </div>
      `);
    };
    injectUI();

    const undoStackMeasure=[],redoStackMeasure=[];
    const commit=(operation)=>{
      undoStackMeasure.push({model:clone(model),label:"measurement"});
      if(undoStackMeasure.length>40)undoStackMeasure.shift();
      redoStackMeasure.length=0;
      operation();
      persist();
      renderUI();
      renderOverlay();
    };

    const svgPosition=event=>{
      const point=svg.createSVGPoint();
      point.x=event.clientX;
      point.y=event.clientY;
      return point.matrixTransform(svg.getScreenCTM().inverse());
    };
    const createOverlayLine=(from,to,labelText)=>{
      overlayGroup.appendChild(createSvg("line",{x1:from.x,y1:from.y,x2:to.x,y2:to.y,class:"measurement-overlay-line"}));
      overlayGroup.appendChild(createSvg("circle",{cx:from.x,cy:from.y,r:5,class:"measurement-overlay-point"}));
      overlayGroup.appendChild(createSvg("circle",{cx:to.x,cy:to.y,r:5,class:"measurement-overlay-point"}));
      const label=createSvg("text",{x:(from.x+to.x)/2,y:(from.y+to.y)/2-9,class:"measurement-overlay-label","text-anchor":"middle"});
      label.textContent=labelText;
      overlayGroup.appendChild(label);
    };

    function renderOverlay(){
      if(!overlayGroup)return;
      overlayGroup.replaceChildren();
      overlayGroup.style.display=overlayVisible?"":"none";
      const target=activePiece();
      if(!target)return;
      measurementDefinitions.forEach(definition=>{
        if(definition.pieceId!==target.id||definition.type==="edge")return;
        if(definition.type==="distance"&&definition.vertexIds?.length===2){
          const from=getVertex(target,definition.vertexIds[0]),to=getVertex(target,definition.vertexIds[1]);
          if(from&&to)createOverlayLine(from,to,`${definition.name||"Measurement"}: ${formatPhysical(modelDistance(from,to))}`);
        }
      });
      if(calibration?.referenceVertexIds?.length===2){
        const refs=calibration.referenceVertexIds.map(id=>getVertex(target,id));
        if(refs[0]&&refs[1])createOverlayLine(refs[0],refs[1],"Calibration reference");
      }
    }

    function renderUI(){
      load();
      const target=activePiece();
      if(!target)return;
      const unit=root.querySelector("[data-display-unit]");
      if(unit)unit.value=displayUnit;
      const perimeter=target.closed?boundaryDistance(target):null;
      const boundary=boundaryDistance(target);
      root.querySelector("[data-piece-perimeter]").textContent=perimeter===null?"Unavailable":formatPhysical(perimeter);
      root.querySelector("[data-boundary-length]").textContent=boundary===null?"Unavailable":formatPhysical(boundary);
      root.querySelector("[data-calibration-status]").textContent=calibration?"Calibrated":"Uncalibrated";
      root.querySelector("[data-calibration-summary]").textContent=calibration
        ?`Project: ${calibration.scaleMmPerModelUnit.toFixed(6)} mm/model unit · ${calibration.referenceDistanceModel.toFixed(1)} model units = ${fromMm(calibration.realDistanceMm,calibration.unit).toFixed(3)} ${calibration.unit}`
        :"Project calibration is not set.";

      const list=root.querySelector("[data-measurement-list]");
      const relevant=measurementDefinitions.filter(definition=>!definition.pieceId||definition.pieceId===target.id);
      list.innerHTML=relevant.length?relevant.map(definition=>{
        let value=null;
        if(definition.type==="distance"&&definition.vertexIds?.length===2){
          const from=getVertex(target,definition.vertexIds[0]),to=getVertex(target,definition.vertexIds[1]);
          if(from&&to)value=modelDistance(from,to);
        }else if(definition.type==="edge"&&definition.edgeId){
          const edge=target.edges.find(item=>item.id===definition.edgeId);
          if(edge)value=edgeLength(edge,target);
        }else if(definition.type==="perimeter")value=target.closed?boundaryDistance(target):null;
        else if(definition.type==="boundary")value=boundaryDistance(target);
        const valid=value!==null;
        return `<div class="measurement-item" data-measurement-id="${definition.id}">
          <div class="between"><b class="small">${definition.name||"Measurement"}</b><span class="badge ${valid?"good":"warn"}">${valid?"Valid":"Invalid reference"}</span></div>
          <div class="tiny muted">${definition.type} · ${valid?formatPhysical(value):"Unavailable"}</div>
          <div class="row" style="margin-top:6px"><button type="button" class="btn sm" data-measurement-rename="${definition.id}">Rename</button><button type="button" class="btn sm" data-measurement-delete="${definition.id}">Delete</button></div>
        </div>`;
      }).join(""):"<div class='tiny muted'>No measurement definitions.</div>";

      const constraintList=root.querySelector("[data-constraint-list]");
      const relevantConstraints=constraints.filter(item=>item.pieceId===target.id);
      constraintList.innerHTML=relevantConstraints.length?relevantConstraints.map(item=>{
        const from=getVertex(target,item.vertexIds?.[0]),to=getVertex(target,item.vertexIds?.[1]);
        if(!from||!to)return `<div class="measurement-item"><b class="small">${item.name}</b><div class="tiny muted">Missing vertex reference</div><button type="button" class="btn sm" data-constraint-delete="${item.id}">Remove</button></div>`;
        const currentModel=modelDistance(from,to),targetMm=convertMm(item.targetDistance,item.unit);
        const currentMm=toPhysicalMm(currentModel);
        let status="Cannot evaluate";
        if(currentMm!==null){
          const toleranceMm=convertMm(item.tolerance||0.1,"mm");
          status=Math.abs(currentMm-targetMm)<=toleranceMm?"Satisfied":"Not satisfied";
        }
        const diff=currentMm===null?"Calibration required":`Difference ${format(Math.abs(currentMm-targetMm))}`;
        return `<div class="measurement-item"><div class="between"><b class="small">${item.name}</b><span class="badge ${status==="Satisfied"?"good":"warn"}">${status}</span></div><div class="tiny muted">Current ${formatPhysical(currentModel)} · Target ${fromMm(targetMm,displayUnit).toFixed(3)} ${displayUnit}</div><div class="tiny muted">${diff}</div><button type="button" class="btn sm" style="margin-top:6px" data-constraint-delete="${item.id}">Remove</button></div>`;
      }).join(""):"<div class='tiny muted'>No target constraints.</div>";
      root.querySelector("[data-overlay-toggle]").textContent=overlayVisible?"Hide overlays":"Show overlays";
      renderOverlay();
    }

    root.querySelectorAll("[data-piece-select]").forEach(button=>{
      button.addEventListener("click",()=>{
        activePieceId=button.dataset.pieceId;
        selectedVertices=[];calibrationVertices=[];
        renderUI();
      });
    });
    root.querySelectorAll("[data-measure-tool]").forEach(button=>{
      button.addEventListener("click",()=>{
        measurementMode=button.dataset.measureTool;
        selectedVertices=[];calibrationVertices=[];
        root.querySelectorAll("[data-measure-tool]").forEach(item=>item.classList.toggle("active",item===button));
        if(measurementMode==="distance")setStatus("Select first vertex, then second vertex.");
        if(measurementMode==="calibrate")setStatus("Calibration: select two vertices, enter distance, then confirm.");
        if(measurementMode==="constraint")setStatus("Constraint: select two vertices, enter target distance.");
      });
    });

    svg.addEventListener("pointerdown",event=>{
      const vertexElement=event.target.closest?.("[data-vertex-id]");
      if(!vertexElement||!measurementMode)return;
      const target=activePiece();
      const id=vertexElement.dataset.vertexId;
      if(!getVertex(target,id))return;
      event.stopPropagation();
      if(measurementMode==="distance"){
        selectedVertices.push(id);
        if(selectedVertices.length===1)setStatus("First vertex selected. Select the second vertex.");
        if(selectedVertices.length===2){
          const first=getVertex(target,selectedVertices[0]),second=getVertex(target,selectedVertices[1]);
          if(first&&second){
            const length=modelDistance(first,second);
            commit(()=>{
              measurementDefinitions.push({id:`M-${++idSequence}`,name:`Point ${first.id} to ${second.id}`,type:"distance",pieceId:target.id,vertexIds:[first.id,second.id],unit:displayUnit});
            });
            setStatus(`Distance ${formatPhysical(length)}. Overlay added.`);
          }
          selectedVertices=[];
        }
      }else if(measurementMode==="calibrate"){
        calibrationVertices.push(id);
        if(calibrationVertices.length===1)setStatus("First calibration vertex selected.");
        if(calibrationVertices.length===2)setStatus("Calibration pair selected. Enter the real distance.");
      }else if(measurementMode==="constraint"){
        selectedVertices.push(id);
        if(selectedVertices.length===1)setStatus("First constraint vertex selected.");
        if(selectedVertices.length===2)setStatus("Constraint vertices selected. Enter a target distance.");
      }
    },true);

    svg.addEventListener("pointerdown",event=>{
      const edgeElement=event.target.closest?.("[data-edge-id]");
      if(!edgeElement)return;
      const target=activePiece();
      const edge=target.edges.find(item=>item.id===edgeElement.dataset.edgeId);
      if(!edge)return;
      const length=edgeLength(edge,target);
      if(length!==null)setStatus(`Edge ${edge.id}: ${formatPhysical(length)} · ${edge.type==="curve"?"curve":"straight"}.`);
    });

    root.querySelector("[data-display-unit]").addEventListener("change",event=>{
      displayUnit=event.target.value;
      persist();
      renderUI();
      setStatus(`Display unit changed to ${displayUnit}. Geometry unchanged.`);
    });
    root.querySelector("[data-overlay-toggle]").addEventListener("click",()=>{
      overlayVisible=!overlayVisible;persist();renderOverlay();
      setStatus(overlayVisible?"Measurement overlays shown.":"Measurement overlays hidden.");
    });
    root.querySelector("[data-overlay-clear]").addEventListener("click",()=>{
      overlayVisible=false;persist();renderOverlay();
      setStatus("Measurement overlays cleared.");
    });
    root.querySelector("[data-calibration-confirm]").addEventListener("click",()=>{
      if(calibrationVertices.length!==2){setStatus("Select exactly two calibration vertices.");return;}
      const input=root.querySelector("[data-calibration-distance]");
      const unit=root.querySelector("[data-calibration-unit]").value;
      const real=Number(input.value);
      if(!Number.isFinite(real)||real<=0){setStatus("Calibration rejected: positive distance required.");return;}
      const target=activePiece();
      const first=getVertex(target,calibrationVertices[0]),second=getVertex(target,calibrationVertices[1]);
      if(!first||!second){setStatus("Calibration reference vertices are missing.");return;}
      const modelLength=modelDistance(first,second);
      if(modelLength<=0){setStatus("Calibration rejected: vertices are coincident.");return;}
      const realMm=convertMm(real,unit);
      commit(()=>{
        calibration={
          scope:"project",
          scaleMmPerModelUnit:realMm/modelLength,
          referencePieceId:target.id,
          referenceVertexIds:[first.id,second.id],
          referenceDistanceModel:modelLength,
          realDistanceMm:realMm,
          realDistance:real,
          unit
        };
      });
      setStatus(`Project calibration set: ${calibration.scaleMmPerModelUnit.toFixed(6)} mm/model unit.`);
    });
    root.querySelector("[data-calibration-remove]").addEventListener("click",()=>{
      if(!calibration){setStatus("No calibration is set.");return;}
      commit(()=>{calibration=null;});
      setStatus("Project calibration removed.");
    });

    root.querySelector("[data-create-measurement]").addEventListener("click",()=>{
      if(selectedVertices.length!==2){setStatus("Select two vertices with Measure Distance first.");return;}
      const name=prompt("Measurement name","Point-to-point distance");
      if(!name)return;
      commit(()=>{
        measurementDefinitions.push({id:`M-${++idSequence}`,name:name.trim(),type:"distance",pieceId:activePiece().id,vertexIds:[...selectedVertices],unit:displayUnit});
      });
      selectedVertices=[];
      setStatus("Measurement definition created.");
    });
    root.addEventListener("click",event=>{
      const rename=event.target.closest?.("[data-measurement-rename]");
      if(rename){
        const definition=measurementDefinitions.find(item=>item.id===rename.dataset.measurementRename);
        if(!definition)return;
        const name=prompt("Measurement name",definition.name);
        if(!name)return;
        commit(()=>{definition.name=name.trim();});
        setStatus("Measurement renamed.");
      }
      const deleteMeasurement=event.target.closest?.("[data-measurement-delete]");
      if(deleteMeasurement){
        commit(()=>{measurementDefinitions=measurementDefinitions.filter(item=>item.id!==deleteMeasurement.dataset.measurementDelete);});
        setStatus("Measurement deleted.");
      }
      const deleteConstraint=event.target.closest?.("[data-constraint-delete]");
      if(deleteConstraint){
        commit(()=>{constraints=constraints.filter(item=>item.id!==deleteConstraint.dataset.constraintDelete);});
        setStatus("Constraint removed.");
      }
    });

    root.querySelector("[data-create-constraint]").addEventListener("click",()=>{
      if(selectedVertices.length!==2){setStatus("Select two vertices with Constraint tool first.");return;}
      const input=root.querySelector("[data-constraint-target]");
      const unit=root.querySelector("[data-constraint-unit]").value;
      const targetDistance=Number(input.value);
      if(!Number.isFinite(targetDistance)||targetDistance<=0){setStatus("Constraint rejected: positive target required.");return;}
      commit(()=>{
        constraints.push({id:`C-${++idSequence}`,name:"Target distance",type:"distance",pieceId:activePiece().id,vertexIds:[...selectedVertices],targetDistance,unit,tolerance:0.1});
      });
      selectedVertices=[];
      setStatus("Constraint created. Geometry was not moved.");
    });

    document.addEventListener("keydown",event=>{
      const editable=event.target.matches("input, textarea, select, [contenteditable='true']");
      if(editable)return;
      if(event.key==="Escape"&&measurementMode){
        measurementMode=null;selectedVertices=[];calibrationVertices=[];
        root.querySelectorAll("[data-measure-tool]").forEach(item=>item.classList.remove("active"));
        setStatus("Measurement operation cancelled.");event.preventDefault();
      }
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"&&undoStackMeasure.length&&!event.shiftKey){
        event.preventDefault();event.stopPropagation();
        redoStackMeasure.push({model:clone(model)});
        model=undoStackMeasure.pop().model;
        measurementDefinitions=model.measurements||[];
        constraints=model.constraints||[];
        calibration=model.calibration||null;
        persist();renderUI();setStatus("Measurement change undone.");
      }else if((event.ctrlKey||event.metaKey)&&((event.key.toLowerCase()==="y")||(event.shiftKey&&event.key.toLowerCase()==="z"))&&redoStackMeasure.length){
        event.preventDefault();event.stopPropagation();
        undoStackMeasure.push({model:clone(model)});
        model=redoStackMeasure.pop().model;
        measurementDefinitions=model.measurements||[];
        constraints=model.constraints||[];
        calibration=model.calibration||null;
        persist();renderUI();setStatus("Measurement change redone.");
      }
    },true);

    setInterval(()=>{
      try{
        const saved=localStorage.getItem(storageKey);
        if(saved){
          const parsed=JSON.parse(saved);
          if(parsed?.pieces){
            model=parsed;
            measurementDefinitions=model.measurements||measurementDefinitions;
            constraints=model.constraints||constraints;
            calibration=model.calibration||calibration;
            if(model.measurementPreferences){displayUnit=model.measurementPreferences.displayUnit||displayUnit;overlayVisible=model.measurementPreferences.overlayVisible!==false;}
            renderUI();
          }
        }
      }catch(_){}
    },700);

    renderUI();
  });
})();
