(() => {
  const ns = "http://www.w3.org/2000/svg";
  const geometryKey = "patnex-version-b-geometry-v1";
  const featureKey = "patnex-version-b-pattern-features-v1";

  document.addEventListener("DOMContentLoaded", () => {
    const root=document.querySelector("[data-screen='pattern-editor']");
    if(!root)return;
    const canvas=root.querySelector("[data-editor-canvas]");
    const svg=canvas?.querySelector("svg");
    if(!canvas||!svg)return;

    let activePieceId="FS-FR-01";
    let activeFeatureTool="select";
    let selectedFeatureId=null;
    let draftPoints=[];
    let dragFeature=null;
    let undoStack=[];
    let redoStack=[];
    let model={pieces:[]};

    const defaultFeatures=()=>({version:1,pieces:{
      "FS-FR-01":{
        annotations:{pieceName:"Front panel",pieceNumber:"FS-FR-01",cutQuantity:"1",fabric:"Shell",note:"Military field shirt front"},
        features:[]
      },
      "FS-BK-01":{annotations:{pieceName:"Back panel",pieceNumber:"FS-BK-01",cutQuantity:"1",fabric:"Shell",note:""},features:[]},
      "FS-SL-01":{annotations:{pieceName:"Two-piece sleeve",pieceNumber:"FS-SL-01",cutQuantity:"2",fabric:"Shell",note:""},features:[]},
      "FS-AC-01":{annotations:{pieceName:"Pocket / collar set",pieceNumber:"FS-AC-01",cutQuantity:"1",fabric:"Shell",note:""},features:[]}
    }});
    let state=defaultFeatures();
    try{
      const saved=JSON.parse(localStorage.getItem(featureKey)||"null");
      if(saved?.pieces)state=saved;
    }catch(_){state=defaultFeatures();}
    try{
      const geometry=JSON.parse(localStorage.getItem(geometryKey)||"null");
      if(geometry?.pieces)model=geometry;
    }catch(_){}

    const clone=value=>JSON.parse(JSON.stringify(value));
    const piece=()=>model.pieces?.find(item=>item.id===activePieceId);
    const pieceState=()=>{
      state.pieces[activePieceId] ||= {annotations:{pieceName:"Pattern piece",pieceNumber:activePieceId,cutQuantity:"1",fabric:"",note:""},features:[]};
      return state.pieces[activePieceId];
    };
    const setStatus=message=>{
      const status=root.querySelector("[data-tool-status]");
      if(status)status.textContent=message;
    };
    const persist=()=>{
      localStorage.setItem(featureKey,JSON.stringify(state));
    };
    const commit=(label,operation)=>{
      const before=clone(state);
      operation();
      undoStack.push({state:before,label});
      if(undoStack.length>40)undoStack.shift();
      redoStack.length=0;
      persist();
      render();
      renderPanel();
    };
    const undo=()=>{
      if(!undoStack.length){setStatus("Nothing to undo.");return;}
      redoStack.push({state:clone(state)});
      state=undoStack.pop().state;
      persist();render();renderPanel();setStatus("Pattern feature change undone.");
    };
    const redo=()=>{
      if(!redoStack.length){setStatus("Nothing to redo.");return;}
      undoStack.push({state:clone(state)});
      state=redoStack.pop().state;
      persist();render();renderPanel();setStatus("Pattern feature change redone.");
    };

    let featureGroup=svg.querySelector("[data-pattern-feature-layer]");
    if(!featureGroup){
      featureGroup=document.createElementNS(ns,"g");
      featureGroup.setAttribute("data-pattern-feature-layer","true");
      featureGroup.setAttribute("pointer-events","all");
      svg.appendChild(featureGroup);
    }
    const createSvg=(tag,attributes={})=>{
      const element=document.createElementNS(ns,tag);
      Object.entries(attributes).forEach(([key,value])=>element.setAttribute(key,String(value)));
      return element;
    };
    const svgPosition=event=>{
      const point=svg.createSVGPoint();
      point.x=event.clientX;
      point.y=event.clientY;
      return point.matrixTransform(svg.getScreenCTM().inverse());
    };
    const nextId=(type)=>`${type}-${Date.now().toString(36)}-${Math.floor(Math.random()*1000)}`;

    const render=()=>{
      featureGroup.replaceChildren();
      const targetState=pieceState();
      (targetState.features||[]).filter(feature=>feature.visible!==false).forEach(feature=>{
        if(feature.type==="dart"){
          const group=createSvg("g",{class:selectedFeatureId===feature.id?"pattern-feature is-selected":"pattern-feature","data-feature-id":feature.id});
          group.appendChild(createSvg("line",{x1:feature.apex.x,y1:feature.apex.y,x2:feature.left.x,y2:feature.left.y,class:"dart-line"}));
          group.appendChild(createSvg("line",{x1:feature.apex.x,y1:feature.apex.y,x2:feature.right.x,y2:feature.right.y,class:"dart-line"}));
          group.appendChild(createSvg("line",{x1:feature.left.x,y1:feature.left.y,x2:feature.right.x,y2:feature.right.y,class:"dart-opening"}));
          const label=createSvg("text",{x:feature.apex.x,y:feature.apex.y-8,class:"feature-label","text-anchor":"middle"});
          label.textContent=feature.label||"Dart";
          group.appendChild(label);
          featureGroup.appendChild(group);
        }else if(feature.type==="notch"){
          const edge=(piece()?.edges||[]).find(item=>item.id===feature.edgeId);
          const from=edge?piece().vertices.find(vertex=>vertex.id===edge.from):null;
          const to=edge?piece().vertices.find(vertex=>vertex.id===edge.to):null;
          if(!from||!to)return;
          const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
          const position=feature.position||0.5;
          const base={x:from.x+dx*position,y:from.y+dy*position};
          const normal={x:-dy/length,y:dx/length};
          const depth=feature.depth||12;
          const group=createSvg("g",{class:selectedFeatureId===feature.id?"pattern-feature is-selected":"pattern-feature","data-feature-id":feature.id});
          group.appendChild(createSvg("line",{x1:base.x,y1:base.y,x2:base.x+normal.x*depth,y2:base.y+normal.y*depth,class:"notch-mark"}));
          if(feature.notchType==="double"){
            group.appendChild(createSvg("line",{x1:base.x-5,y1:base.y,x2:base.x-5+normal.x*depth,y2:base.y+normal.y*depth,class:"notch-mark"}));
          }
          featureGroup.appendChild(group);
        }else if(feature.type==="grainline"){
          const group=createSvg("g",{class:selectedFeatureId===feature.id?"pattern-feature is-selected":"pattern-feature","data-feature-id":feature.id});
          group.appendChild(createSvg("line",{x1:feature.start.x,y1:feature.start.y,x2:feature.end.x,y2:feature.end.y,class:"grainline-feature"}));
          const dx=feature.end.x-feature.start.x,dy=feature.end.y-feature.start.y,length=Math.hypot(dx,dy)||1;
          const angle=Math.atan2(dy,dx);
          const arrowX=feature.end.x-arrowPoints(angle).x,arrowY=feature.end.y-arrowPoints(angle).y;
          group.appendChild(createSvg("path",{d:`M ${feature.end.x} ${feature.end.y} L ${arrowX-3} ${arrowY-3} M ${feature.end.x} ${feature.end.y} L ${arrowX+3} ${arrowY+3}`,class:"grainline-feature"}));
          const label=createSvg("text",{x:(feature.start.x+feature.end.x)/2,y:(feature.start.y+feature.end.y)/2-8,class:"feature-label","text-anchor":"middle"});
          label.textContent=feature.label||"Grainline";
          group.appendChild(label);
          featureGroup.appendChild(group);
        }else if(feature.type==="internal-line"){
          const group=createSvg("g",{class:selectedFeatureId===feature.id?"pattern-feature is-selected":"pattern-feature","data-feature-id":feature.id});
          const points=(feature.points||[]).map(point=>`${point.x},${point.y}`).join(" ");
          group.appendChild(createSvg("polyline",{points,class:"internal-line-feature"}));
          if(feature.label&&feature.points?.length){
            const point=feature.points[0];
            const label=createSvg("text",{x:point.x,y:point.y-8,class:"feature-label"});
            label.textContent=feature.label;
            group.appendChild(label);
          }
          featureGroup.appendChild(group);
        }else if(feature.type==="fold-line"){
          const group=createSvg("g",{class:selectedFeatureId===feature.id?"pattern-feature is-selected":"pattern-feature","data-feature-id":feature.id});
          group.appendChild(createSvg("line",{x1:feature.start.x,y1:feature.start.y,x2:feature.end.x,y2:feature.end.y,class:"fold-line-feature"}));
          if(feature.label){
            const label=createSvg("text",{x:(feature.start.x+feature.end.x)/2,y:(feature.start.y+feature.end.y)/2-8,class:"feature-label","text-anchor":"middle"});
            label.textContent=feature.label;
            group.appendChild(label);
          }
          featureGroup.appendChild(group);
        }else if(feature.type==="marking-point"){
          const group=createSvg("g",{class:selectedFeatureId===feature.id?"pattern-feature is-selected":"pattern-feature","data-feature-id":feature.id});
          group.appendChild(createSvg("circle",{cx:feature.position.x,cy:feature.position.y,r:6,class:"marking-point-feature"}));
          if(feature.label){
            const label=createSvg("text",{x:feature.position.x+9,y:feature.position.y-8,class:"feature-label"});
            label.textContent=feature.label;
            group.appendChild(label);
          }
          featureGroup.appendChild(group);
        }
      });
    };
    const arrowPoints=angle=>({x:12*Math.cos(angle),y:12*Math.sin(angle)});

    const injectUI=()=>{
      const rail=root.querySelector(".tool-rail");
      rail?.insertAdjacentHTML("beforeend",`
        <span class="tool-divider"></span>
        <button type="button" class="tool" data-feature-tool="dart" title="Add dart">DART</button>
        <button type="button" class="tool" data-feature-tool="notch" title="Add notch">NOT</button>
        <button type="button" class="tool" data-feature-tool="grainline" title="Add grainline">GRN</button>
        <button type="button" class="tool" data-feature-tool="internal-line" title="Add internal line">LINE</button>
        <button type="button" class="tool" data-feature-tool="fold-line" title="Add fold line">FOLD</button>
        <button type="button" class="tool" data-feature-tool="marking-point" title="Add marking point">PT</button>
      `);
      const workbar=root.querySelector(".workbar");
      workbar?.insertAdjacentHTML("beforeend",`
        <button type="button" class="btn sm" data-feature-action="undo">Undo feature</button>
        <button type="button" class="btn sm" data-feature-action="redo">Redo feature</button>
      `);
      const inspector=root.querySelector(".properties");
      inspector?.insertAdjacentHTML("beforeend",`
        <div class="prop-group pattern-features-panel">
          <div class="between"><h3>Pattern features</h3><span class="badge" data-feature-count>0 features</span></div>
          <div class="feature-list" data-feature-list></div>
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn sm" data-feature-fallback="dart">Add dart</button>
            <button type="button" class="btn sm" data-feature-fallback="grainline">Add grainline</button>
          </div>
          <div class="row" style="margin-top:6px">
            <button type="button" class="btn sm" data-feature-fallback="fold-line">Add fold</button>
            <button type="button" class="btn sm" data-feature-fallback="internal-line">Add line</button>
            <button type="button" class="btn sm" data-feature-fallback="notch">Add notch</button>
          </div>
        </div>
        <div class="prop-group">
          <h3>Piece annotations</h3>
          <div class="field"><label for="annotation-name">Piece name</label><input id="annotation-name" class="control" data-annotation="pieceName"></div>
          <div class="field" style="margin-top:7px"><label for="annotation-number">Piece number</label><input id="annotation-number" class="control" data-annotation="pieceNumber"></div>
          <div class="field" style="margin-top:7px"><label for="annotation-cut">Cut quantity</label><input id="annotation-cut" class="control" data-annotation="cutQuantity"></div>
          <div class="field" style="margin-top:7px"><label for="annotation-fabric">Fabric designation</label><input id="annotation-fabric" class="control" data-annotation="fabric"></div>
          <div class="field" style="margin-top:7px"><label for="annotation-note">Construction note</label><textarea id="annotation-note" class="control" data-annotation="note"></textarea></div>
          <button type="button" class="btn sm" style="margin-top:7px" data-feature-action="save-annotations">Save annotations</button>
        </div>
        <div class="prop-group">
          <h3>Selected feature</h3>
          <div class="prop-row"><span>Type</span><b data-feature-selected-type>None</b></div>
          <div class="prop-row"><span>ID</span><b data-feature-selected-id>—</b></div>
          <div class="field" style="margin-top:7px"><label for="feature-label">Label</label><input id="feature-label" class="control" data-feature-label></div>
          <div class="row" style="margin-top:7px">
            <button type="button" class="btn sm" data-feature-action="apply-label">Apply</button>
            <button type="button" class="btn sm" data-feature-action="toggle">Hide/show</button>
            <button type="button" class="btn sm" data-feature-action="delete">Delete</button>
            <button type="button" class="btn sm" data-feature-action="add-mark-at-center">Add center mark</button>
          </div>
        </div>
      `);
    };
    injectUI();

    const selectedFeature=()=>pieceState().features.find(feature=>feature.id===selectedFeatureId);
    const renderPanel=()=>{
      const targetState=pieceState();
      const features=targetState.features||[];
      root.querySelector("[data-feature-count]").textContent=`${features.length} feature${features.length===1?"":"s"}`;
      root.querySelector("[data-feature-list]").innerHTML=features.length?features.map(feature=>`
        <button type="button" class="feature-item ${feature.id===selectedFeatureId?"active":""}" data-feature-select="${feature.id}">
          <span class="badge">${feature.type}</span><b class="small">${feature.label||feature.type}</b>
        </button>
      `).join(""):"<div class='tiny muted'>No pattern features on this piece.</div>";
      const annotations=targetState.annotations||{};
      root.querySelector("[data-annotation='pieceName']").value=annotations.pieceName||"";
      root.querySelector("[data-annotation='pieceNumber']").value=annotations.pieceNumber||"";
      root.querySelector("[data-annotation='cutQuantity']").value=annotations.cutQuantity||"";
      root.querySelector("[data-annotation='fabric']").value=annotations.fabric||"";
      root.querySelector("[data-annotation='note']").value=annotations.note||"";
      const selected=selectedFeature();
      root.querySelector("[data-feature-selected-type]").textContent=selected?.type||"None";
      root.querySelector("[data-feature-selected-id]").textContent=selected?.id||"—";
      root.querySelector("[data-feature-label]").value=selected?.label||"";
    };

    root.querySelectorAll("[data-feature-tool]").forEach(button=>{
      button.addEventListener("click",()=>{
        activeFeatureTool=button.dataset.featureTool;
        draftPoints=[];
        root.querySelectorAll("[data-feature-tool]").forEach(item=>item.classList.toggle("active",item===button));
        const messages={
          dart:"Dart tool: select apex, then left opening point, then right opening point.",
          notch:"Notch tool: select an edge or click two canvas points to define one marking.",
          grainline:"Grainline tool: click start, then end.",
          "internal-line":"Internal line tool: click points; Escape or switch tool to finish.",
          "fold-line":"Fold-line tool: click start, then end.",
          "marking-point":"Marking-point tool: click a position."
        };
        setStatus(messages[activeFeatureTool]);
      });
    });

    root.querySelectorAll("[data-piece-select]").forEach(button=>{
      button.addEventListener("click",()=>{
        activePieceId=button.dataset.pieceId;
        selectedFeatureId=null;
        draftPoints=[];
        renderPanel();
        render();
      });
    });

    root.querySelector("[data-feature-action='save-annotations']").addEventListener("click",()=>{
      commit("Edit piece annotations",()=>{
        const annotations=pieceState().annotations||{};
        root.querySelectorAll("[data-annotation]").forEach(input=>{
          annotations[input.dataset.annotation]=input.value.trim();
        });
        pieceState().annotations=annotations;
      });
      setStatus("Piece annotations saved.");
    });
    root.querySelector("[data-feature-action='apply-label']").addEventListener("click",()=>{
      const selected=selectedFeature();
      if(!selected){setStatus("Select a pattern feature first.");return;}
      const label=root.querySelector("[data-feature-label]").value.trim();
      commit("Edit pattern feature label",()=>{selected.label=label||selected.type;});
    });
    root.querySelector("[data-feature-action='toggle']").addEventListener("click",()=>{
      const selected=selectedFeature();
      if(!selected){setStatus("Select a pattern feature first.");return;}
      commit("Toggle pattern feature",()=>{selected.visible=selected.visible===false;});
    });
    root.querySelector("[data-feature-action='delete']").addEventListener("click",()=>{
      if(!selectedFeatureId){setStatus("Select a pattern feature first.");return;}
      commit("Delete pattern feature",()=>{pieceState().features=pieceState().features.filter(feature=>feature.id!==selectedFeatureId);selectedFeatureId=null;});
    });
    root.querySelector("[data-feature-action='add-mark-at-center']").addEventListener("click",()=>{
      commit("Create center marking point",()=>{
        pieceState().features.push({id:nextId("mark"),type:"marking-point",pieceId:activePieceId,position:{x:500,y:340},label:"Center mark",visible:true});
      });
      selectedFeatureId=pieceState().features[pieceState().features.length-1].id;
      setStatus("Center marking point added.");
    });
    root.querySelectorAll("[data-feature-fallback]").forEach(button=>{
      button.addEventListener("click",()=>{
        const type=button.dataset.featureFallback;
        commit(`Create ${type}`,()=>{
          if(type==="dart"){
            pieceState().features.push({id:nextId("dart"),type:"dart",pieceId:activePieceId,apex:{x:500,y:250},left:{x:430,y:330},right:{x:570,y:330},width:140,length:109,label:"Dart",visible:true});
          }else if(type==="grainline"){
            pieceState().features.push({id:nextId("grain"),type:"grainline",pieceId:activePieceId,start:{x:500,y:180},end:{x:500,y:520},label:"Grainline",visible:true});
          }else if(type==="fold-line"){
            pieceState().features.push({id:nextId("fold"),type:"fold-line",pieceId:activePieceId,start:{x:500,y:160},end:{x:500,y:540},label:"Fold line",visible:true});
          }else if(type==="internal-line"){
            pieceState().features.push({id:nextId("line"),type:"internal-line",pieceId:activePieceId,points:[{x:390,y:300},{x:500,y:380},{x:610,y:300}],label:"Internal line",visible:true});
          }else if(type==="notch"){
            const edge=(piece()?.edges||[])[0];
            pieceState().features.push({id:nextId("notch"),type:"notch",pieceId:activePieceId,edgeId:edge?.id||null,position:0.5,depth:12,notchType:"single",label:"Notch",visible:true});
          }
        });
        const features=pieceState().features;
        selectedFeatureId=features[features.length-1]?.id||null;
        setStatus(`${type==="internal-line"?"Internal line":type[0].toUpperCase()+type.slice(1)} fallback feature created.`);
      });
    });
    root.querySelector("[data-feature-action='undo']").addEventListener("click",undo);
    root.querySelector("[data-feature-action='redo']").addEventListener("click",redo);

    root.addEventListener("click",event=>{
      const item=event.target.closest?.("[data-feature-select]");
      if(item){
        selectedFeatureId=item.dataset.featureSelect;
        render();renderPanel();
      }
      const selectedFeatureElement=event.target.closest?.("[data-feature-id]");
      if(selectedFeatureElement){
        selectedFeatureId=selectedFeatureElement.dataset.featureId;
        render();renderPanel();
      }
    });

    svg.addEventListener("click",event=>{
      if(!activeFeatureTool||activeFeatureTool==="select")return;
      const point=svgPosition(event);
      draftPoints.push({x:point.x,y:point.y});
      if(activeFeatureTool==="marking-point"){
        commit("Create marking point",()=>{
          pieceState().features.push({id:nextId("mark"),type:"marking-point",pieceId:activePieceId,position:{x:point.x,y:point.y},label:"Marking point",visible:true});
        });
        selectedFeatureId=pieceState().features[pieceState().features.length-1].id;
        draftPoints=[];
        setStatus("Marking point added.");
        return;
      }
      if(activeFeatureTool==="grainline"||activeFeatureTool==="fold-line"){
        if(draftPoints.length<2)return;
        const [start,end]=draftPoints;
        commit(activeFeatureTool==="grainline"?"Create grainline":"Create fold line",()=>{
          pieceState().features.push(activeFeatureTool==="grainline"
            ?{id:nextId("grain"),type:"grainline",pieceId:activePieceId,start,end,label:"Grainline",visible:true}
            :{id:nextId("fold"),type:"fold-line",pieceId:activePieceId,start,end,label:"Fold line",visible:true});
        });
        selectedFeatureId=pieceState().features[pieceState().features.length-1].id;
        draftPoints=[];setStatus(activeFeatureTool==="grainline"?"Grainline created.":"Fold line created.");
        return;
      }
      if(activeFeatureTool==="dart"){
        if(draftPoints.length===1)setStatus("Apex selected. Select left opening point.");
        if(draftPoints.length===2)setStatus("Left opening selected. Select right opening point.");
        if(draftPoints.length===3){
          const [apex,left,right]=draftPoints;
          commit("Create dart",()=>{
            pieceState().features.push({id:nextId("dart"),type:"dart",pieceId:activePieceId,apex,left,right,width:Math.hypot(right.x-left.x,right.y-left.y),length:Math.hypot(apex.x-left.x,apex.y-left.y),label:"Dart",visible:true});
          });
          selectedFeatureId=pieceState().features[pieceState().features.length-1].id;
          draftPoints=[];setStatus("Dart marking created.");
        }
        return;
      }
      if(activeFeatureTool==="internal-line"){
        setStatus(`Internal line: ${draftPoints.length} point${draftPoints.length===1?"":"s"} selected. Press Escape to finish.`);
      }
    });

    canvas.addEventListener("pointerdown",event=>{
      if(!activeFeatureTool||activeFeatureTool==="select")return;
      if(activeFeatureTool==="marking-point"){
        const rect=svg.getBoundingClientRect();
        const point={
          x:(event.clientX-rect.left)*(1000/rect.width),
          y:(event.clientY-rect.top)*(680/rect.height)
        };
        commit("Create marking point",()=>{
          pieceState().features.push({id:nextId("mark"),type:"marking-point",pieceId:activePieceId,position:{x:point.x,y:point.y},label:"Marking point",visible:true});
        });
        selectedFeatureId=pieceState().features[pieceState().features.length-1].id;
        setStatus("Marking point added.");
      }
    });

    window.addEventListener("keydown",event=>{
      const editable=event.target.matches("input, textarea, select, [contenteditable='true']");
      if(editable)return;
      if(event.key==="Escape"){
        if(activeFeatureTool==="internal-line"&&draftPoints.length>=2){
          const points=draftPoints.map(point=>({...point}));
          commit("Create internal line",()=>{pieceState().features.push({id:nextId("line"),type:"internal-line",pieceId:activePieceId,points,label:"Internal line",visible:true});});
          selectedFeatureId=pieceState().features[pieceState().features.length-1].id;
        }
        draftPoints=[];setStatus("Feature operation cancelled or finished.");
      }else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"&&!event.shiftKey){event.preventDefault();undo();}
      else if((event.ctrlKey||event.metaKey)&&((event.key.toLowerCase()==="y")||(event.shiftKey&&event.key.toLowerCase()==="z"))){event.preventDefault();redo();}
    });

    render();
    renderPanel();
  });
})();
