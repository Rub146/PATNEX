(() => {
  const storageKey = "patnex-version-b-geometry-v1";
  const historyKey = "patnex-version-b-geometry-history-v1";
  const ns = "http://www.w3.org/2000/svg";

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.querySelector("[data-screen='pattern-editor']");
    if (!root) return;

    const canvas = root.querySelector("[data-editor-canvas]");
    const svg = canvas?.querySelector("svg");
    const layer = svg?.querySelector("[data-geometry-layer]");
    if (!canvas || !svg || !layer) return;

    let idSequence = 100;
    let activePieceId = "FS-FR-01";
    let activeTool = "Select";
    let selected = { type:"piece", id:activePieceId };
    let pendingVertexId = null;
    let pendingPolygon = [];
    let pendingCurve = null;
    let drag = null;
    let dragBefore = null;
    let pan = null;
    const undoStack = [];
    const redoStack = [];
    try {
      const savedHistory=JSON.parse(localStorage.getItem(historyKey)||"null");
      if(savedHistory?.undo||savedHistory?.redo){
        undoStack.push(...(Array.isArray(savedHistory.undo)?savedHistory.undo:[]));
        redoStack.push(...(Array.isArray(savedHistory.redo)?savedHistory.redo:[]));
      }
    } catch (_) {}

    const clone = value => JSON.parse(JSON.stringify(value));
    const makePiece = (id,name,coordinates,metadata) => {
      const vertices = coordinates.map((point,index)=>({id:`V-${id}-${index+1}`,x:point[0],y:point[1],kind:"boundary"}));
      const edges = vertices.map((vertex,index)=>({
        id:`E-${id}-${index+1}`,
        from:vertex.id,
        to:vertices[(index+1)%vertices.length].id,
        type:"line"
      }));
      return {id,name,vertices,edges,closed:true,curves:[],measurements:[],metadata};
    };
    const defaultModel = () => ({version:2,pieces:[
      makePiece("FS-FR-01","Front panel",[[320,168],[405,128],[595,128],[680,168],[650,273],[632,553],[368,553],[350,273]],{baseSize:"M",sampleWidth:36,sampleHeight:62}),
      makePiece("FS-BK-01","Back panel",[[325,168],[410,128],[590,128],[675,168],[645,273],[628,553],[372,553],[355,273]],{baseSize:"M",sampleWidth:38,sampleHeight:64}),
      makePiece("FS-SL-01","Two-piece sleeve",[[390,220],[540,220],[610,510],[470,550],[350,500]],{baseSize:"M",sampleWidth:28,sampleHeight:60}),
      makePiece("FS-AC-01","Pocket / collar set",[[420,300],[520,300],[520,390],[420,390]],{baseSize:"M",sampleWidth:24,sampleHeight:32})
    ]});

    let model = defaultModel();
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.pieces?.length && parsed.pieces.every(piece=>Array.isArray(piece.vertices)&&Array.isArray(piece.edges))) model = parsed;
        model.version = 2;
        model.pieces=(model.pieces||[]).filter(piece=>piece&&Array.isArray(piece.vertices)&&Array.isArray(piece.edges));
        model.pieces.forEach(piece=>{
          piece.name ||= "Pattern piece";
          piece.curves ||= [];
          piece.measurements ||= [];
          piece.metadata ||= {};
          piece.edges.forEach(edge=>edge.type ||= "line");
        });
      }
    } catch (_) {
      model = defaultModel();
    }

    const piece = () => {
      if(!Array.isArray(model.pieces))model.pieces=[];
      model.pieces=model.pieces.filter(Boolean).filter(item=>Array.isArray(item.vertices)&&Array.isArray(item.edges)).map(item=>{
        item.name ||= "Pattern piece";
        item.vertices ||= [];
        item.edges ||= [];
        item.curves ||= [];
        item.measurements ||= [];
        item.metadata ||= {};
        return item;
      });
      const selectedPiece=model.pieces.find(item=>item.id===activePieceId);
      if(selectedPiece)return selectedPiece;
      if(model.pieces.length){
        activePieceId=model.pieces[0].id;
        return model.pieces[0];
      }
      model.pieces=defaultModel().pieces;
      activePieceId=model.pieces[0].id;
      return model.pieces[0];
    };
    const vertex = (targetPiece,id) => targetPiece.vertices.find(item=>item.id===id);
    const createSvg = (tag,attributes={}) => {
      const element = document.createElementNS(ns,tag);
      Object.entries(attributes).forEach(([key,value])=>element.setAttribute(key,String(value)));
      return element;
    };
    const setStatus = message => {
      const status = root.querySelector("[data-tool-status]");
      if (status) status.textContent = message;
    };
    const setProperties = (name,note) => {
      const nameOutput = root.querySelector("[data-selected-element]");
      const noteOutput = root.querySelector("[data-element-note]");
      if (nameOutput) nameOutput.textContent = name;
      if (noteOutput) noteOutput.textContent = note;
    };
    const svgPosition = event => {
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      return point.matrixTransform(svg.getScreenCTM().inverse());
    };
    const renderTransform = () => {
      const zoom = Number(root.querySelector("[data-zoom-value]")?.textContent.replace("%",""))||100;
      svg.style.transform = `translate(${Number(svg.dataset.panX)||0}px, ${Number(svg.dataset.panY)||0}px) scale(${zoom/100})`;
    };
    const save = () => {
      let measurementState = null;
      try {
        const existing=JSON.parse(localStorage.getItem(storageKey)||"null");
        measurementState=existing&&{
          measurements:existing.measurements,
          constraints:existing.constraints,
          calibration:existing.calibration,
          measurementPreferences:existing.measurementPreferences
        };
      } catch (_) {}
      const payload=clone(model);
      if(measurementState){
        payload.measurements=measurementState.measurements;
        payload.constraints=measurementState.constraints;
        payload.calibration=measurementState.calibration;
        payload.measurementPreferences=measurementState.measurementPreferences;
      }
      localStorage.setItem(storageKey,JSON.stringify(payload));
      localStorage.setItem(historyKey,JSON.stringify({
        undo:undoStack.slice(-60),
        redo:redoStack.slice(-60)
      }));
      const saveStatus = root.querySelector("[data-save-status]");
      if (saveStatus) saveStatus.textContent = "Geometry saved in this browser";
    };
    const record = (before,label) => {
      undoStack.push({model:clone(before),label});
      if (undoStack.length>60) undoStack.shift();
      redoStack.length = 0;
    };
    const commit = (label,operation) => {
      const before = clone(model);
      operation(model);
      record(before,label);
      save();
      render();
    };
    const undo = () => {
      if (!undoStack.length) { setStatus("Nothing to undo."); return; }
      redoStack.push({model:clone(model),label:"Redo state"});
      model = undoStack.pop().model;
      selected = {type:"piece",id:activePieceId};
      save();
      render();
      setStatus("Undo applied.");
    };
    const redo = () => {
      if (!redoStack.length) { setStatus("Nothing to redo."); return; }
      undoStack.push({model:clone(model),label:"Undo state"});
      model = redoStack.pop().model;
      selected = {type:"piece",id:activePieceId};
      save();
      render();
      setStatus("Redo applied.");
    };

    window.PATNEX_GEOMETRY_EDITOR={
      getModel:()=>clone(model),
      getActivePieceId:()=>activePieceId,
      setActivePieceId:id=>{
        if(model.pieces.some(piece=>piece.id===id)){
          activePieceId=id;
          selected={type:"piece",id};
          render();
          return true;
        }
        return false;
      },
      commit:(label,operation)=>{
        commit(label,operation);
      },
      save,
      undo,
      redo,
      getHistory:()=>({undo:undoStack.map(entry=>clone(entry)),redo:redoStack.map(entry=>clone(entry))})
    };

    const validate = target => {
      const issues = [];
      const vertexIds = new Set(target.vertices.map(item=>item.id));
      if (vertexIds.size!==target.vertices.length) issues.push("Duplicate vertex IDs detected.");
      if (target.closed&&target.vertices.length<3) issues.push("A closed boundary needs at least 3 vertices.");
      const edgeKeys = new Set();
      target.edges.forEach(edge=>{
        if (!vertexIds.has(edge.from)||!vertexIds.has(edge.to)) issues.push(`Edge ${edge.id} references a missing vertex.`);
        if (edge.from===edge.to) issues.push(`Edge ${edge.id} is self-connected.`);
        const key=[edge.from,edge.to].sort().join(":");
        if (edgeKeys.has(key)&&edge.type==="line") issues.push(`Duplicate connection ${key} detected.`);
        edgeKeys.add(key);
      });
      target.curves.forEach(curve=>{
        if (!vertexIds.has(curve.startVertexId)||!vertexIds.has(curve.controlVertexId)||!vertexIds.has(curve.endVertexId)) issues.push(`Curve ${curve.id} references a missing vertex.`);
      });
      return issues;
    };

    const rebuildBoundaryEdges = target => {
      const extra = target.edges.filter(edge=>{
        const from=vertex(target,edge.from),to=vertex(target,edge.to);
        if(!from||!to)return false;
        return edge.type==="connection" || edge.type==="curve";
      });
      target.edges = extra;
      if (target.closed&&target.vertices.length>=3) {
        target.vertices.forEach((item,index)=>{
          const next=target.vertices[(index+1)%target.vertices.length];
          target.edges.push({id:`E-${++idSequence}`,from:item.id,to:next.id,type:"line"});
        });
      } else if (!target.closed&&target.vertices.length>=2) {
        for(let index=0;index<target.vertices.length-1;index++) {
          target.edges.push({id:`E-${++idSequence}`,from:target.vertices[index].id,to:target.vertices[index+1].id,type:"line"});
        }
      }
    };

    const addControls = () => {
      const rail = root.querySelector(".tool-rail");
      rail?.insertAdjacentHTML("beforeend",`
        <span class="tool-divider"></span>
        <button type="button" class="tool" data-edit-tool="Add Vertex" title="Add vertex to edge">＋V</button>
        <button type="button" class="tool" data-edit-tool="Delete Vertex" title="Delete selected vertex">−V</button>
        <button type="button" class="tool" data-edit-tool="Split Edge" title="Split selected edge">÷E</button>
        <button type="button" class="tool" data-edit-tool="Delete Edge" title="Delete selected edge">−E</button>
        <button type="button" class="tool" data-edit-tool="Connect" title="Connect two vertices">V/V</button>
      `);
      const workbar = root.querySelector(".workbar");
      workbar?.insertAdjacentHTML("beforeend",`
        <button type="button" class="btn sm" data-phase-action="duplicate">Duplicate</button>
        <button type="button" class="btn sm" data-phase-action="rename">Rename</button>
        <button type="button" class="btn sm" data-phase-action="delete">Delete piece</button>
        <button type="button" class="btn sm" data-phase-action="undo">Undo</button>
        <button type="button" class="btn sm" data-phase-action="redo">Redo</button>
      `);
      const inspector = root.querySelector(".properties");
      inspector?.insertAdjacentHTML("beforeend",`
        <div class="prop-group" data-phase-selection>
          <h3>Selected geometry</h3>
          <div data-phase-properties class="geometry-properties"></div>
        </div>
        <div class="prop-group">
          <h3>Boundary</h3>
          <div class="row"><button type="button" class="btn sm" data-boundary-action="close">Close boundary</button><button type="button" class="btn sm" data-boundary-action="open">Open boundary</button></div>
        </div>
        <div class="prop-group">
          <h3>Rename piece</h3>
          <input class="control" data-piece-name-input aria-label="Piece name">
          <button type="button" class="btn sm" style="margin-top:7px" data-phase-action="rename-inline">Apply name</button>
        </div>
      `);
    };
    addControls();

    const syncPieceList = () => {
      const list = root.querySelector(".editor-pieces .piece-list");
      if (!list) return;
      list.replaceChildren();
      model.pieces=model.pieces.filter(Boolean).filter(item=>Array.isArray(item.vertices)&&Array.isArray(item.edges));
      model.pieces.forEach((item,index)=>{
        item.name ||= "Pattern piece";
        const button=document.createElement("button");
        button.type="button";
        button.className=`piece-option${item.id===activePieceId?" active":""}`;
        button.dataset.pieceSelect=item.name;
        button.dataset.pieceId=item.id;
        button.innerHTML=`<span class="piece-index">${String(index+1).padStart(2,"0")}</span><span>${item.name}</span>`;
        button.addEventListener("click",()=>{
          activePieceId=item.id;
          selected={type:"piece",id:item.id};
          pendingVertexId=null;
          pendingPolygon=[];
          pendingCurve=null;
          root.querySelectorAll("[data-piece-select]").forEach(control=>control.classList.toggle("active",control===button));
          root.querySelector("[data-canvas-piece-title]").textContent=item.name.toUpperCase();
          setStatus(`Selected ${item.name}.`);
          syncPieceList();
          render();
        });
        list.appendChild(button);
      });
      const count = root.querySelector(".editor-pieces .prop-group .eyebrow");
      if (count) count.textContent = `${model.pieces.length} PIECE${model.pieces.length===1?"":"S"}`;
    };

    const updateProperties = () => {
      const target = piece();
      if (!target) return;
      target.name ||= "Pattern piece";
      target.vertices ||= [];
      target.edges ||= [];
      target.curves ||= [];
      const setText=(selector,value)=>{const element=root.querySelector(selector);if(element)element.textContent=String(value);};
      setText("[data-piece-name]",target.name);
      setText(".editor-inspector [data-piece-name]",target.name);
      setText(".editor-inspector [data-piece-id]",target.id||"");
      setText("[data-piece-vertices]",target.vertices.length);
      setText("[data-piece-edges]",target.edges.length);
      setText("[data-piece-closed]",target.closed?"Closed":"Open");
      setText("[data-piece-curves]",target.curves.length);
      const nameInput=root.querySelector("[data-piece-name-input]");
      if(nameInput)nameInput.value=target.name;
      const issues = validate(target);
      root.querySelector("[data-geometry-validation]").textContent = issues.length?issues.join(" "):"No validation issues.";

      const detail = root.querySelector("[data-phase-properties]");
      if (!detail) return;
      if (selected.type==="vertex") {
        const item = vertex(target,selected.id);
        if (!item) return;
        const connected = target.edges.filter(edge=>edge.from===item.id||edge.to===item.id).map(edge=>edge.id);
        detail.innerHTML=`<div class="prop-row"><span>Object</span><b>Vertex</b></div><div class="prop-row"><span>ID</span><b>${item.id}</b></div><div class="prop-row"><span>Piece</span><b>${target.name}</b></div><div class="prop-row"><span>X</span><b>${item.x.toFixed(1)}</b></div><div class="prop-row"><span>Y</span><b>${item.y.toFixed(1)}</b></div><div class="prop-row"><span>Connected edges</span><b>${connected.join(", ")||"None"}</b></div>`;
      } else if (selected.type==="edge") {
        const item = target.edges.find(edge=>edge.id===selected.id);
        if (!item) return;
        const from=vertex(target,item.from),to=vertex(target,item.to);
        const length=from&&to?Math.hypot(to.x-from.x,to.y-from.y):null;
        detail.innerHTML=`<div class="prop-row"><span>Object</span><b>Edge</b></div><div class="prop-row"><span>ID</span><b>${item.id}</b></div><div class="prop-row"><span>Type</span><b>${item.type||"line"}</b></div><div class="prop-row"><span>Start</span><b>${item.from}</b></div><div class="prop-row"><span>End</span><b>${item.to}</b></div>${length!==null?`<div class="prop-row"><span>Length</span><b>${length.toFixed(1)} SVG units</b></div>`:""}`;
      } else if (selected.type==="curve") {
        const item = target.curves.find(curve=>curve.id===selected.id);
        detail.innerHTML=item?`<div class="prop-row"><span>Object</span><b>Curve</b></div><div class="prop-row"><span>ID</span><b>${item.id}</b></div><div class="prop-row"><span>Type</span><b>Quadratic</b></div><div class="prop-row"><span>Start</span><b>${item.startVertexId}</b></div><div class="prop-row"><span>Control</span><b>${item.controlVertexId}</b></div><div class="prop-row"><span>End</span><b>${item.endVertexId}</b></div>`:"<span class='tiny muted'>No curve selected</span>";
      } else {
        detail.innerHTML=`<div class="prop-row"><span>Object</span><b>Pattern piece</b></div><div class="prop-row"><span>Name</span><b>${target.name}</b></div><div class="prop-row"><span>ID</span><b>${target.id}</b></div>`;
      }
    };

    const render = () => {
      layer.replaceChildren();
      const target=piece();
      syncPieceList();
      updateProperties();
      const boundary=target.vertices.filter(item=>item.kind==="boundary");
      if(boundary.length>=2){
        const outline=target.closed
          ?createSvg("path",{d:`M ${boundary.map(item=>`${item.x} ${item.y}`).join(" L ")} Z`,class:"geometry-outline"})
          :createSvg("polyline",{points:boundary.map(item=>`${item.x},${item.y}`).join(" "),class:"geometry-outline geometry-open"});
        layer.appendChild(outline);
        const xs=boundary.map(item=>item.x),ys=boundary.map(item=>item.y);
        const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
        layer.appendChild(createSvg("path",{d:`M ${minX-8} ${minY-8} L ${maxX+8} ${minY-8} L ${maxX+8} ${maxY+8} L ${minX-8} ${maxY+8} Z`,class:"geometry-seam","data-seam-layer":"true"}));
        layer.appendChild(createSvg("line",{x1:(minX+maxX)/2,y1:minY,x2:(minX+maxX)/2,y2:maxY,class:"geometry-grain","data-grain-layer":"true"}));
        const label=createSvg("text",{x:(minX+maxX)/2,y:(minY+maxY)/2,class:"geometry-piece-label","data-label-layer":"true","text-anchor":"middle"});
        label.textContent=`${target.name.toUpperCase()} · ${target.id}`;
        layer.appendChild(label);
      }

      target.edges.forEach(edge=>{
        const from=vertex(target,edge.from),to=vertex(target,edge.to);
        if(!from||!to)return;
        const line=createSvg("line",{x1:from.x,y1:from.y,x2:to.x,y2:to.y,class:`geometry-edge${selected.type==="edge"&&selected.id===edge.id?" is-selected":""}`,"data-edge-id":edge.id});
        line.addEventListener("pointerdown",event=>{
          event.stopPropagation();
          if(activeTool==="Add Vertex"||activeTool==="Split Edge"){
            splitEdge(edge.id,svgPosition(event));
          }else if(activeTool==="Delete Edge"){
            deleteEdge(edge.id);
          }else if(activeTool==="Select"){
            selected={type:"edge",id:edge.id};
            setStatus(`Selected edge ${edge.id}.`);
            render();
          }
        });
        layer.appendChild(line);
      });

      target.curves.forEach(curve=>{
        const start=vertex(target,curve.startVertexId),control=vertex(target,curve.controlVertexId),end=vertex(target,curve.endVertexId);
        if(!start||!control||!end)return;
        layer.appendChild(createSvg("line",{x1:start.x,y1:start.y,x2:control.x,y2:control.y,class:"curve-handle"}));
        layer.appendChild(createSvg("line",{x1:control.x,y1:control.y,x2:end.x,y2:end.y,class:"curve-handle"}));
        const path=createSvg("path",{d:`M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`,class:`geometry-curves${selected.type==="curve"&&selected.id===curve.id?" is-selected":""}`,"data-curve-id":curve.id});
        path.addEventListener("pointerdown",event=>{
          event.stopPropagation();
          selected={type:"curve",id:curve.id};
          setStatus(`Selected curve ${curve.id}.`);
          render();
        });
        layer.appendChild(path);
      });

      target.measurements.forEach(measurement=>{
        const from=vertex(target,measurement.from),to=vertex(target,measurement.to);
        if(!from||!to)return;
        const distance=Math.hypot(to.x-from.x,to.y-from.y);
        layer.appendChild(createSvg("line",{x1:from.x,y1:from.y,x2:to.x,y2:to.y,class:"geometry-measurement"}));
        const label=createSvg("text",{x:(from.x+to.x)/2,y:(from.y+to.y)/2-8,class:"geometry-measurement-label"});
        label.textContent=`${distance.toFixed(1)} SVG units`;
        layer.appendChild(label);
      });

      target.vertices.forEach(item=>{
        const circle=createSvg("circle",{cx:item.x,cy:item.y,r:item.kind==="control"?6:7,class:`geometry-vertex ${item.kind==="control"?"geometry-control":""}${selected.type==="vertex"&&selected.id===item.id?" is-selected":""}`,"data-vertex-id":item.id,tabindex:"0"});
        circle.addEventListener("pointerdown",event=>{
          event.stopPropagation();
          if(activeTool==="Select"){
            selected={type:"vertex",id:item.id};
            drag={pointerId:event.pointerId,vertexId:item.id};
            dragBefore=clone(model);
            setStatus(`Selected vertex ${item.id}. Drag to move.`);
            render();
          }else if(activeTool==="Delete Vertex"){
            deleteVertex(item.id);
          }
        });
        layer.appendChild(circle);
      });
      if(pendingPolygon.length){
        layer.appendChild(createSvg("polyline",{points:pendingPolygon.map(item=>`${item.x},${item.y}`).join(" "),class:"geometry-polygon-preview"}));
      }
    };

    const splitEdge = (edgeId,position) => {
      const target=piece();
      const edge=target.edges.find(item=>item.id===edgeId);
      if(!edge){setStatus("Edge is no longer available.");return;}
      const from=vertex(target,edge.from),to=vertex(target,edge.to);
      const curve=target.curves.find(item=>item.startVertexId===edge.from&&item.endVertexId===edge.to);
      if(curve){setStatus("Curved edge splitting is not implemented in Phase 2.");return;}
      if(!from||!to)return;
      commit("Split edge",()=>{
        const ratio=from&&to?((position.x-from.x)*(to.x-from.x)+(position.y-from.y)*(to.y-from.y))/((to.x-from.x)**2+(to.y-from.y)**2):0.5;
        const clamped=Math.max(0.05,Math.min(0.95,ratio));
        const newVertex={id:`V-${++idSequence}`,x:from.x+(to.x-from.x)*clamped,y:from.y+(to.y-from.y)*clamped,kind:"boundary"};
        target.vertices.push(newVertex);
        target.edges=target.edges.filter(item=>item.id!==edgeId);
        target.edges.push({id:`E-${++idSequence}`,from:from.id,to:newVertex.id,type:"line"});
        target.edges.push({id:`E-${++idSequence}`,from:newVertex.id,to:to.id,type:"line"});
        if(target.closed){
          rebuildBoundaryEdges(target);
        }
        selected={type:"vertex",id:newVertex.id};
      });
      setStatus("Edge split. New vertex inserted into the boundary model.");
    };

    const deleteVertex = vertexId => {
      const target=piece();
      const item=vertex(target,vertexId);
      if(!item)return;
      if(target.closed&&target.vertices.length<=3){
        setStatus("Deletion rejected: a closed boundary needs at least 3 vertices.");
        return;
      }
      commit("Delete vertex",()=>{
        target.vertices=target.vertices.filter(value=>value.id!==vertexId);
        target.edges=target.edges.filter(edge=>edge.from!==vertexId&&edge.to!==vertexId);
        target.curves=target.curves.filter(curve=>curve.startVertexId!==vertexId&&curve.controlVertexId!==vertexId&&curve.endVertexId!==vertexId);
        target.measurements=target.measurements.filter(measurement=>measurement.from!==vertexId&&measurement.to!==vertexId);
        rebuildBoundaryEdges(target);
        selected={type:"piece",id:target.id};
      });
      setStatus(`Vertex ${vertexId} deleted.`);
    };

    const deleteEdge = edgeId => {
      const target=piece();
      const edge=target.edges.find(item=>item.id===edgeId);
      if(!edge)return;
      commit("Delete edge",()=>{
        target.edges=target.edges.filter(item=>item.id!==edgeId);
        if(target.closed){
          target.closed=false;
          rebuildBoundaryEdges(target);
        }
        selected={type:"piece",id:target.id};
      });
      setStatus(`Edge ${edgeId} deleted. Closed boundary opened when required.`);
    };

    const closeBoundary = () => {
      const target=piece();
      if(target.closed){setStatus("Boundary is already closed.");return;}
      if(target.vertices.filter(item=>item.kind==="boundary").length<3){setStatus("A closed boundary needs at least 3 vertices.");return;}
      commit("Close boundary",()=>{
        target.closed=true;
        rebuildBoundaryEdges(target);
      });
      setStatus("Boundary closed.");
    };
    const openBoundary = () => {
      const target=piece();
      if(!target.closed){setStatus("Boundary is already open.");return;}
      commit("Open boundary",()=>{
        target.closed=false;
        rebuildBoundaryEdges(target);
      });
      setStatus("Boundary opened.");
    };

    root.querySelectorAll("[data-piece-select]").forEach(button=>{
      button.addEventListener("click",()=>{
        activePieceId=button.dataset.pieceId;
        selected={type:"piece",id:activePieceId};
        pendingVertexId=null;
        pendingPolygon=[];
        pendingCurve=null;
        root.querySelectorAll("[data-piece-select]").forEach(item=>item.classList.toggle("active",item===button));
        root.querySelector("[data-canvas-piece-title]").textContent=button.dataset.pieceSelect.toUpperCase();
        setStatus(`Selected ${button.dataset.pieceSelect}.`);
        render();
      });
    });

    root.querySelectorAll("[data-geometry-tool]").forEach(button=>{
      button.addEventListener("click",()=>{
        activeTool=button.dataset.geometryTool;
        pendingVertexId=null;
        pendingPolygon=[];
        pendingCurve=null;
        root.querySelectorAll("[data-geometry-tool]").forEach(item=>item.classList.toggle("active",item===button));
        root.querySelectorAll("[data-edit-tool]").forEach(item=>item.classList.remove("active"));
        canvas.classList.toggle("tool-pan",activeTool==="Pan");
        const messages={
          Select:"Select vertex, edge, or curve.",
          Point:"Click the canvas to add a model vertex.",
          Line:"Select two existing vertices to connect.",
          Polygon:"Place polygon vertices sequentially, then close the boundary.",
          Curve:"Select a start vertex, click a control position, then select an end vertex.",
          Measure:"Select two existing vertices for a SVG-unit reference.",
          Pan:"Drag the canvas to pan."
        };
        setStatus(messages[activeTool]||"");
      });
    });
    root.querySelectorAll("[data-edit-tool]").forEach(button=>{
      button.addEventListener("click",()=>{
        activeTool=button.dataset.editTool;
        pendingVertexId=null;
        pendingPolygon=[];
        pendingCurve=null;
        root.querySelectorAll("[data-edit-tool]").forEach(item=>item.classList.toggle("active",item===button));
        root.querySelectorAll("[data-geometry-tool]").forEach(item=>item.classList.remove("active"));
        const messages={
          "Add Vertex":"Click an edge to insert a vertex.",
          "Delete Vertex":"Select a vertex to delete.",
          "Split Edge":"Click an edge to split it.",
          "Delete Edge":"Click an edge to delete it.",
          "Connect":"Select two existing vertices."
        };
        setStatus(messages[activeTool]||"");
      });
    });

    svg.addEventListener("click",event=>{
      if(activeTool==="Select"||activeTool==="Pan")return;
      const target=event.target.closest?.("[data-vertex-id]");
      const targetPiece=piece();
      const point=svgPosition(event);

      if(activeTool==="Point"){
        if(targetPiece.vertices.some(item=>Math.hypot(item.x-point.x,item.y-point.y)<10)){
          setStatus("A vertex already exists at that location.");return;
        }
        commit("Add vertex",()=>{
          targetPiece.vertices.push({id:`V-${++idSequence}`,x:point.x,y:point.y,kind:"boundary"});
          selected={type:"vertex",id:targetPiece.vertices[targetPiece.vertices.length-1].id};
        });
        setStatus("Vertex added to the geometry model.");
        return;
      }
      if(activeTool==="Polygon"){
        pendingPolygon.push({x:point.x,y:point.y});
        setStatus(`Polygon draft: ${pendingPolygon.length} vertices.`);
        render();return;
      }
      if(activeTool==="Curve"&&pendingCurve&&!pendingCurve.controlVertexId&&!target){
        commit("Place curve control",()=>{
          const control={id:`V-${++idSequence}`,x:point.x,y:point.y,kind:"control"};
          targetPiece.vertices.push(control);
          pendingCurve.controlVertexId=control.id;
          selected={type:"vertex",id:control.id};
        });
        setStatus("Control point placed. Select an existing end vertex.");
        return;
      }
      if(["Line","Connect","Measure","Curve"].includes(activeTool)){
        if(!target){setStatus(`Select an existing vertex for ${activeTool.toLowerCase()}.`);return;}
        const id=target.dataset.vertexId;
        if(activeTool==="Line"||activeTool==="Connect"){
          if(!pendingVertexId){pendingVertexId=id;setStatus("First vertex selected. Select a second vertex.");return;}
          if(pendingVertexId===id){pendingVertexId=null;setStatus("A vertex cannot connect to itself.");return;}
          const duplicate=targetPiece.edges.some(edge=>(edge.from===pendingVertexId&&edge.to===id)||(edge.to===pendingVertexId&&edge.from===id));
          if(duplicate){pendingVertexId=null;setStatus("Duplicate edge rejected.");return;}
          commit("Connect vertices",()=>{
            targetPiece.edges.push({id:`E-${++idSequence}`,from:pendingVertexId,to:id,type:"connection"});
          });
          pendingVertexId=null;setStatus("Vertices connected.");
          return;
        }
        if(activeTool==="Measure"){
          if(!pendingVertexId){pendingVertexId=id;setStatus("First measurement vertex selected.");return;}
          if(pendingVertexId===id){pendingVertexId=null;setStatus("Choose two different vertices.");return;}
          commit("Add measurement",()=>{
            targetPiece.measurements.push({id:`M-${++idSequence}`,from:pendingVertexId,to:id});
          });
          pendingVertexId=null;setStatus("Prototype measurement reference added.");
          return;
        }
        if(activeTool==="Curve"){
          if(!pendingCurve){
            pendingCurve={startVertexId:id};setStatus("Curve start selected. Click a control position.");return;
          }
          if(!pendingCurve.controlVertexId){
            commit("Place curve control",()=>{
              const control={id:`V-${++idSequence}`,x:point.x,y:point.y,kind:"control"};
              targetPiece.vertices.push(control);
              pendingCurve.controlVertexId=control.id;
              selected={type:"vertex",id:control.id};
            });
            setStatus("Control point placed. Select an existing end vertex.");return;
          }
          if(pendingCurve.startVertexId===id){setStatus("Curve start and end must differ.");return;}
          commit("Add curve",()=>{
            targetPiece.curves.push({id:`C-${++idSequence}`,...pendingCurve,endVertexId:id});
            pendingCurve=null;
          });
          setStatus("Quadratic curve added.");
        }
      }
    });

    root.querySelector("[data-polygon-close]").addEventListener("click",()=>{
      if(pendingPolygon.length<3){setStatus("A closed boundary needs at least 3 vertices.");return;}
      const target=piece();
      commit("Close polygon",()=>{
        target.vertices=pendingPolygon.map(point=>({id:`V-${++idSequence}`,x:point.x,y:point.y,kind:"boundary"}));
        target.edges=[];
        target.closed=true;
        rebuildBoundaryEdges(target);
      });
      pendingPolygon=[];setStatus("Polygon boundary closed.");
    });
    root.querySelector("[data-polygon-cancel]").addEventListener("click",()=>{pendingPolygon=[];pendingVertexId=null;pendingCurve=null;setStatus("Incomplete operation cancelled.");render();});

    root.querySelectorAll("[data-boundary-action]").forEach(button=>{
      button.addEventListener("click",()=>button.dataset.boundaryAction==="close"?closeBoundary():openBoundary());
    });

    root.querySelector("[data-save-geometry]").addEventListener("click",()=>{save();setStatus("Geometry saved.");});
    root.querySelector("[data-reset-geometry]").addEventListener("click",()=>{
      if(!confirm("Reset this piece geometry to the prototype model?"))return;
      commit("Reset geometry",()=>{model=defaultModel();activePieceId="FS-FR-01";selected={type:"piece",id:activePieceId};pendingPolygon=[];});
      setStatus("Geometry reset.");
    });

    root.querySelectorAll("[data-phase-action]").forEach(button=>{
      button.addEventListener("click",()=>{
        const action=button.dataset.phaseAction;
        if(action==="undo")undo();
        if(action==="redo")redo();
        if(action==="duplicate"){
          const target=piece();
          commit("Duplicate piece",()=>{
            const copy=clone(target);
            copy.id=`${target.id}-COPY-${++idSequence}`;
            copy.name=`${target.name} copy`;
            const remap=new Map();
            copy.vertices.forEach(item=>{const old=item.id;item.id=`V-${++idSequence}`;remap.set(old,item.id);item.x+=25;item.y+=25;});
            copy.edges.forEach(item=>{
              item.id=`E-${++idSequence}`;
              item.from=remap.get(item.from)||item.from;
              item.to=remap.get(item.to)||item.to;
            });
            copy.curves.forEach(item=>{
              item.id=`C-${++idSequence}`;
              item.startVertexId=remap.get(item.startVertexId)||item.startVertexId;
              item.controlVertexId=remap.get(item.controlVertexId)||item.controlVertexId;
              item.endVertexId=remap.get(item.endVertexId)||item.endVertexId;
            });
            copy.measurements=[];
            model.pieces.push(copy);
            activePieceId=copy.id;
            selected={type:"piece",id:copy.id};
          });
          setStatus("Piece duplicated with independent geometry.");
          return;
        }
        if(action==="rename"||action==="rename-inline"){
          const input=root.querySelector("[data-piece-name-input]");
          const name=input?.value.trim();
          if(!name){setStatus("Piece name cannot be empty.");return;}
          commit("Rename piece",()=>{piece().name=name;});
          setStatus("Piece renamed.");
          return;
        }
        if(action==="delete"){
          if(model.pieces.length<=1){setStatus("The final piece cannot be deleted.");return;}
          if(!confirm(`Delete ${piece().name}?`))return;
          commit("Delete piece",()=>{
            const index=model.pieces.findIndex(item=>item.id===activePieceId);
            model.pieces.splice(index,1);
            activePieceId=model.pieces[Math.max(0,index-1)].id;
            selected={type:"piece",id:activePieceId};
          });
          setStatus("Piece deleted.");
        }
      });
    });

    root.querySelectorAll("[data-layer]").forEach(input=>{
      input.addEventListener("change",()=>{
        if(input.dataset.layer==="points")layer.querySelectorAll(".geometry-vertex").forEach(item=>item.classList.toggle("layer-hidden",!input.checked));
        if(input.dataset.layer==="seam")layer.querySelectorAll("[data-seam-layer]").forEach(item=>item.classList.toggle("layer-hidden",!input.checked));
        if(input.dataset.layer==="grain")layer.querySelectorAll("[data-grain-layer]").forEach(item=>item.classList.toggle("layer-hidden",!input.checked));
        if(input.dataset.layer==="labels")layer.querySelectorAll("[data-label-layer]").forEach(item=>item.classList.toggle("layer-hidden",!input.checked));
      });
    });

    root.querySelectorAll("[data-zoom]").forEach(button=>{
      button.addEventListener("click",()=>{
        const output=root.querySelector("[data-zoom-value]");
        const current=Number(output.textContent.replace("%",""))||100;
        const next=Math.max(50,Math.min(200,current+(button.dataset.zoom==="in"?10:-10)));
        output.textContent=`${next}%`;renderTransform();setStatus(`Canvas zoom ${next}%.`);
      });
    });
    root.querySelector("[data-view-reset]").addEventListener("click",()=>{
      svg.dataset.panX="0";svg.dataset.panY="0";root.querySelector("[data-zoom-value]").textContent="100%";renderTransform();setStatus("View fitted to 100%.");
    });

    svg.addEventListener("pointerdown",event=>{
      if(activeTool==="Pan"){
        pan={pointerId:event.pointerId,x:event.clientX,y:event.clientY,panX:Number(svg.dataset.panX)||0,panY:Number(svg.dataset.panY)||0};
        canvas.classList.add("is-panning");event.preventDefault();
        return;
      }
      const vertexElement=event.target.closest?.("[data-vertex-id]");
      if(vertexElement&&activeTool==="Select"){
        const item=vertex(piece(),vertexElement.dataset.vertexId);
        if(!item)return;
        selected={type:"vertex",id:item.id};
        drag={pointerId:event.pointerId,vertexId:item.id};
        dragBefore=clone(model);
        setStatus(`Dragging vertex ${item.id}.`);
        event.preventDefault();
      }
    });
    window.addEventListener("pointermove",event=>{
      if(drag&&event.pointerId===drag.pointerId){
        const point=svgPosition(event),target=piece(),item=vertex(target,drag.vertexId);
        if(item){
          item.x=Math.max(0,Math.min(1000,point.x));
          item.y=Math.max(0,Math.min(680,point.y));
          setProperties(`Vertex ${item.id}`,`Piece: ${target.name} · X ${item.x.toFixed(1)}, Y ${item.y.toFixed(1)}.`);
          render();
        }
      }
      if(pan&&event.pointerId===pan.pointerId){
        svg.dataset.panX=String(pan.panX+event.clientX-pan.x);
        svg.dataset.panY=String(pan.panY+event.clientY-pan.y);
        renderTransform();
      }
    });
    const finishPointer=event=>{
      if(drag&&event.pointerId===drag.pointerId){
        const before=dragBefore;
        drag=null;dragBefore=null;
        if(JSON.stringify(before)!==JSON.stringify(model)){
          undoStack.push({model:clone(before),label:"Move vertex"});
          if(undoStack.length>60)undoStack.shift();
          redoStack.length=0;save();
        }
        setStatus("Vertex move completed.");
      }
      if(pan&&event.pointerId===pan.pointerId){pan=null;canvas.classList.remove("is-panning");setStatus("Canvas panned.");}
    };
    window.addEventListener("pointerup",finishPointer);
    window.addEventListener("pointercancel",finishPointer);

    window.addEventListener("keydown",event=>{
      const editable=event.target.matches("input, textarea, select, [contenteditable='true']");
      if(editable)return;
      if(event.key==="Escape"){
        pendingPolygon=[];pendingVertexId=null;pendingCurve=null;setStatus("Incomplete operation cancelled.");render();event.preventDefault();
      }else if((event.key==="Delete"||event.key==="Backspace")&&selected.type==="vertex"){
        deleteVertex(selected.id);event.preventDefault();
      }else if((event.key==="Delete"||event.key==="Backspace")&&selected.type==="edge"){
        deleteEdge(selected.id);event.preventDefault();
      }else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"){
        if(event.shiftKey)redo();else undo();event.preventDefault();
      }else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="y"){
        redo();event.preventDefault();
      }
    });

    render();
  });
})();



