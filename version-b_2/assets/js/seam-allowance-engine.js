(() => {
  const geometryKey = "patnex-version-b-geometry-v1";
  const measurementKey = "patnex-version-b-measurements-v1";
  const seamKey = "patnex-version-b-seam-allowances-v1";
  const ns = "http://www.w3.org/2000/svg";

  document.addEventListener("DOMContentLoaded", () => {
    const root=document.querySelector("[data-screen='pattern-editor']");
    if(!root)return;
    const canvas=root.querySelector("[data-editor-canvas]");
    const svg=canvas?.querySelector("svg");
    if(!canvas||!svg)return;

    let model=null;
    let activePieceId="FS-FR-01";
    let activeEdgeId=null;
    let configs={};
    let undoStack=[],redoStack=[];
    const clone=value=>JSON.parse(JSON.stringify(value));

    const defaultModel=()=>{
      const make=(id,name,coordinates)=>{const vertices=coordinates.map((p,i)=>({id:`V-${id}-${i+1}`,x:p[0],y:p[1],kind:"boundary"}));const edges=vertices.map((v,i)=>({id:`E-${id}-${i+1}`,from:v.id,to:vertices[(i+1)%vertices.length].id,type:"line"}));return{id,name,vertices,edges,closed:true,curves:[],measurements:[],metadata:{}}};
      return{version:2,pieces:[
        make("FS-FR-01","Front panel",[[320,168],[405,128],[595,128],[680,168],[650,273],[632,553],[368,553],[350,273]]),
        make("FS-BK-01","Back panel",[[325,168],[410,128],[590,128],[675,168],[645,273],[628,553],[372,553],[355,273]]),
        make("FS-SL-01","Two-piece sleeve",[[390,220],[540,220],[610,510],[470,550],[350,500]]),
        make("FS-AC-01","Pocket / collar set",[[420,300],[520,300],[520,390],[420,390]])
      ]};
    };

    const load=()=>{
      try{
        const saved=localStorage.getItem(geometryKey);
        model=saved?JSON.parse(saved):defaultModel();
      }catch(_){model=defaultModel();}
      try{
        const saved=JSON.parse(localStorage.getItem(seamKey)||"null");
        configs=saved?.configs||{};
      }catch(_){configs={};}
      if(model?.pieces){
        model.pieces.forEach(piece=>{
          piece.curves ||= [];
          piece.edges ||= [];
          if(!configs[piece.id]){
            configs[piece.id]={enabled:false,defaultAmountMm:10,edgeOverrides:{},joinStyle:"miter",visible:true,knownEdgeIds:(piece.edges||[]).map(edge=>edge.id)};
          }else{
            configs[piece.id].edgeOverrides ||= {};
            configs[piece.id].knownEdgeIds ||= (piece.edges||[]).map(edge=>edge.id);
            configs[piece.id].joinStyle ||= "miter";
            configs[piece.id].visible = configs[piece.id].visible!==false;
          }
        });
        const ids=new Set(model.pieces.map(piece=>piece.id));
        Object.keys(configs).forEach(id=>{if(!ids.has(id))delete configs[id];});
      }
    };
    load();

    const piece=()=>model?.pieces.find(item=>item.id===activePieceId)||model?.pieces[0];
    const getVertex=(target,id)=>target?.vertices.find(vertex=>vertex.id===id);
    const setStatus=message=>{
      const status=root.querySelector("[data-tool-status]");
      if(status)status.textContent=message;
    };
    const persist=()=>{
      localStorage.setItem(seamKey,JSON.stringify({version:1,configs}));
    };
    const commit=(label,operation)=>{
      const before=clone(configs);
      operation();
      undoStack.push({configs:before,label});
      if(undoStack.length>40)undoStack.shift();
      redoStack.length=0;
      persist();
      reconcile();
      render();
      renderPanel();
    };
    const undo=()=>{
      if(!undoStack.length){setStatus("Nothing to undo.");return;}
      redoStack.push({configs:clone(configs)});
      configs=undoStack.pop().configs;
      persist();reconcile();render();renderPanel();setStatus("Seam allowance change undone.");
    };
    const redo=()=>{
      if(!redoStack.length){setStatus("Nothing to redo.");return;}
      undoStack.push({configs:clone(configs)});
      configs=redoStack.pop().configs;
      persist();reconcile();render();renderPanel();setStatus("Seam allowance change redone.");
    };

    let overlay=svg.querySelector("[data-seam-overlay]");
    if(!overlay){
      overlay=document.createElementNS(ns,"g");
      overlay.setAttribute("data-seam-overlay","true");
      overlay.setAttribute("pointer-events","none");
      svg.appendChild(overlay);
    }

    const calibration=()=>{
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

    const isValidNumber=value=>typeof value==="number"&&Number.isFinite(value)&&value>=0;
    const validatePiece=target=>{
      const issues=[];
      if(!target.closed)issues.push("Open boundaries cannot receive a closed seam allowance offset.");
      if(!target.vertices||target.vertices.length<3)issues.push("At least 3 boundary vertices are required.");
      if(!target.edges||target.edges.length<3)issues.push("At least 3 boundary edges are required.");
      const ids=new Set(target.vertices.map(vertex=>vertex.id));
      if(ids.size!==target.vertices.length)issues.push("Duplicate vertex IDs detected.");
      target.vertices.forEach(vertex=>{
        if(!Number.isFinite(vertex.x)||!Number.isFinite(vertex.y))issues.push(`Vertex ${vertex.id} has invalid coordinates.`);
      });
      target.edges.forEach(edge=>{
        if(!ids.has(edge.from)||!ids.has(edge.to))issues.push(`Edge ${edge.id} references a missing vertex.`);
        const from=getVertex(target,edge.from),to=getVertex(target,edge.to);
        if(from&&to&&Math.hypot(to.x-from.x,to.y-from.y)<0.001)issues.push(`Edge ${edge.id} is degenerate.`);
      });
      const area=target.vertices.reduce((sum,vertex,index)=>{
        const next=target.vertices[(index+1)%target.vertices.length];
        return sum+vertex.x*next.y-next.x*vertex.y;
      },0);
      if(Math.abs(area)<0.001)issues.push("The boundary collapses to zero area.");
      return issues;
    };

    const createSvg=(tag,attributes={})=>{
      const element=document.createElementNS(ns,tag);
      Object.entries(attributes).forEach(([key,value])=>element.setAttribute(key,String(value)));
      return element;
    };
    const lineIntersection=(p1,d1,p2,d2)=>{
      const cross=d1.x*d2.y-d1.y*d2.x;
      if(Math.abs(cross)<0.00001)return null;
      const delta={x:p2.x-p1.x,y:p2.y-p1.y};
      const t=(delta.x*d2.y-delta.y*d2.x)/cross;
      return{x:p1.x+t*d1.x,y:p1.y+t*d1.y};
    };
    const pointInSegment=(point,a,b)=>{
      const cross=(point.x-a.x)*(b.y-a.y)-(point.y-a.y)*(b.x-a.x);
      return Math.abs(cross)<0.5;
    };
    const segmentsIntersect=(a,b,c,d)=>{
      const cross=(p,r,q,s)=>{
        return(p.x-r.x)*(q.y-s.y)-(p.y-r.y)*(q.x-s.x);
      };
      const ccw=(p,q,r)=>((r.y-p.y)*(q.x-p.x)>=(q.y-p.y)*(r.x-p.x));
      return ccw(a,c,d)!==ccw(b,c,d)&&ccw(a,b,c)!==ccw(a,b,d);
    };

    const reconcile=()=>{
      const pieceIds=new Set(model.pieces.map(item=>item.id));
      Object.keys(configs).forEach(id=>{if(!pieceIds.has(id))delete configs[id];});
      model.pieces.forEach(target=>{
        const config=configs[target.id];
        if(!config)return;
        const currentEdgeIds=(target.edges||[]).map(edge=>edge.id);
        const known=config.knownEdgeIds||[];
        const removed=known.filter(id=>!currentEdgeIds.includes(id));
        const added=currentEdgeIds.filter(id=>!known.includes(id));
        if(removed.length&&added.length){
          removed.forEach((removedId,index)=>{
            const override=config.edgeOverrides?.[removedId];
            if(override&&added[index]){
              config.edgeOverrides[added[index]]=clone(override);
            }
          });
        }
        Object.keys(config.edgeOverrides||{}).forEach(edgeId=>{
          if(!currentEdgeIds.includes(edgeId))delete config.edgeOverrides[edgeId];
        });
        config.knownEdgeIds=currentEdgeIds;
      });
    };

    const buildBoundarySegments=target=>{
      const boundary=target.vertices.filter(vertex=>vertex.kind==="boundary");
      if(!target.closed||boundary.length<3)return{segments:[],issues:["Seam allowance requires a closed boundary."]};
      const config=configs[target.id];
      const segments=[];
      for(let index=0;index<boundary.length;index++){
        const from=boundary[index],to=boundary[(index+1)%boundary.length];
        let edge=target.edges.find(item=>
          (item.from===from.id&&item.to===to.id)||(item.to===from.id&&item.from===to.id));
        const curve=target.curves.find(item=>
          (item.startVertexId===from.id&&item.endVertexId===to.id)||(item.endVertexId===from.id&&item.startVertexId===to.id));
        let amount=config.defaultAmountMm;
        if(edge&&config.edgeOverrides?.[edge.id]){
          amount=config.edgeOverrides[edge.id].enabled===false?0:config.edgeOverrides[edge.id].amountMm;
        }
        if(curve){
          const control=getVertex(target,curve.controlVertexId);
          if(control){
            let last={x:from.x,y:from.y};
            for(let step=1;step<=24;step++){
              const t=step/24,mt=1-t;
              const point={
                x:mt*mt*from.x+2*mt*t*control.x+t*t*to.x,
                y:mt*mt*from.y+2*mt*t*control.y+t*t*to.y
              };
              segments.push({from:last,to:point,amount,edgeId:edge?.id||curve.id});
              last=point;
            }
            continue;
          }
        }
        segments.push({from:{x:from.x,y:from.y},to:{x:to.x,y:to.y},amount,edgeId:edge?.id});
      }
      return{segments,issues:[]};
    };

    const offsetBoundary=target=>{
      const config=configs[target.id];
      const validation=validatePiece(target);
      if(validation.length)return{points:[],issues:validation};
      if(!config.enabled)return{points:[],issues:["Seam allowance is disabled."]};
      const cal=calibration();
      const scale=cal&&isValidNumber(cal.scaleMmPerModelUnit)&&cal.scaleMmPerModelUnit>0?cal.scaleMmPerModelUnit:null;
      if(!isValidNumber(config.defaultAmountMm)||config.defaultAmountMm<0){
        return{points:[],issues:["Default seam allowance amount must be zero or greater."]};
      }
      if(config.defaultAmountMm===0&&Object.values(config.edgeOverrides).every(override=>override.enabled===false||override.amountMm===0)){
        return{points:[],issues:["Seam allowance is zero. No offset geometry is generated."]};
      }
      const built=buildBoundarySegments(target);
      if(built.issues.length)return{points:[],issues:built.issues};
      const segments=built.segments;
      if(!segments.length)return{points:[],issues:["No eligible boundary segments."]};

      const area=target.vertices.reduce((sum,vertex,index)=>{
        const next=target.vertices[(index+1)%target.vertices.length];
        return sum+vertex.x*next.y-next.x*vertex.y;
      },0);
      const ccw=area>=0;
      const offsetSegments=segments.map(segment=>{
        const dx=segment.to.x-segment.from.x,dy=segment.to.y-segment.from.y;
        const length=Math.hypot(dx,dy);
        if(length<0.001)return null;
        const tangent={x:dx/length,y:dy/length};
        const normal=ccw?{x:tangent.y,y:-tangent.x}:{x:-tangent.y,y:tangent.x};
        const distance=scale?segment.amount/scale:segment.amount;
        return{
          from:{x:segment.from.x+normal.x*distance,y:segment.from.y+normal.y*distance},
          to:{x:segment.to.x+normal.x*distance,y:segment.to.y+normal.y*distance},
          dx,dy,direction:tangent,normal,distance
        };
      }).filter(Boolean);
      if(!offsetSegments.length)return{points:[],issues:["Offset geometry collapsed."]};

      const points=[];
      const join=config.joinStyle||"miter";
      for(let index=0;index<offsetSegments.length;index++){
        const prev=offsetSegments[(index-1+offsetSegments.length)%offsetSegments.length];
        const next=offsetSegments[index];
        const vertex={x:next.from.x-next.normal.x*next.distance,y:next.from.y-next.normal.y*next.distance};
        if(join==="bevel"){
          points.push(prev.to,{x:next.from.x,y:next.from.y});
        }else if(join==="round"){
          const prevAngle=Math.atan2(prev.to.y-vertex.y,prev.to.x-vertex.x);
          const nextAngle=Math.atan2(next.from.y-vertex.y,next.from.x-vertex.x);
          const radius=Math.max(Math.hypot(prev.to.x-vertex.x,prev.to.y-vertex.y),Math.hypot(next.from.x-vertex.x,next.from.y-vertex.y));
          let delta=nextAngle-prevAngle;
          if(ccw&&delta<0)delta+=Math.PI*2;
          if(!ccw&&delta>0)delta-=Math.PI*2;
          if(Math.abs(delta)>Math.PI)delta=delta>0?delta-Math.PI*2:delta+Math.PI*2;
          for(let step=0;step<=8;step++){
            const angle=prevAngle+(delta*step/8);
            points.push({x:vertex.x+Math.cos(angle)*radius,y:vertex.y+Math.sin(angle)*radius});
          }
        }else{
          const intersection=lineIntersection(prev.from,prev.direction,next.from,next.direction);
          if(!intersection){
            points.push(prev.to,next.from);
          }else{
            const miterLength=Math.hypot(intersection.x-vertex.x,intersection.y-vertex.y);
            const limit=Math.max(1,Math.abs(next.distance),Math.abs(prev.distance))*4;
            if(miterLength>limit)points.push(prev.to,next.from);
            else points.push(intersection);
          }
        }
      }
      if(points.length<3)return{points:[],issues:["Offset geometry collapsed."]};
      for(let index=0;index<points.length;index++){
        const a=points[index],b=points[(index+1)%points.length];
        if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||!Number.isFinite(b.x)||!Number.isFinite(b.y))return{points:[],issues:["Offset geometry contains invalid coordinates."]};
        if(Math.hypot(b.x-a.x,b.y-a.y)<0.001)return{points:[],issues:["Offset geometry collapses along a segment."]};
      }
      for(let i=0;i<points.length;i++){
        for(let j=i+1;j<points.length;j++){
          if(j===i+1||(i===0&&j===points.length-1))continue;
          if(segmentsIntersect(points[i],points[(i+1)%points.length],points[j],points[(j+1)%points.length])){
            return{points:[],issues:["Offset geometry may self-intersect; miter/join fallback is recommended."]};
          }
        }
      }
      return{points,issues:[]};
    };

    const render=()=>{
      overlay.replaceChildren();
      const target=piece();
      if(!target||!configs[target.id])return;
      const config=configs[target.id];
      overlay.style.display=config.visible?"":"none";
      if(!config.enabled)return;
      const result=offsetBoundary(target);
      const status=root.querySelector("[data-seam-validation]");
      if(status)status.textContent=result.issues.length?result.issues.join(" "):"Seam allowance offset is valid.";
      if(!result.points.length)return;
      const path=createSvg("path",{d:`M ${result.points.map(point=>`${point.x} ${point.y}`).join(" L ")} Z`,class:"seam-offset-outline"});
      overlay.appendChild(path);
      const label=createSvg("text",{x:(Math.min(...result.points.map(p=>p.x))+Math.max(...result.points.map(p=>p.x)))/2,y:(Math.min(...result.points.map(p=>p.y))+Math.max(...result.points.map(p=>p.y)))/2,class:"seam-offset-label","text-anchor":"middle"});
      label.textContent=`SA ${config.defaultAmountMm.toFixed(1)} ${calibration()?"mm":"model units · preview"}`;
      overlay.appendChild(label);
    };

    const injectUI=()=>{
      const rail=root.querySelector(".tool-rail");
      rail?.insertAdjacentHTML("beforeend",`
        <span class="tool-divider"></span>
        <button type="button" class="tool" data-seam-action="toggle" title="Toggle seam allowance">SA</button>
      `);
      const inspector=root.querySelector(".properties");
      inspector?.insertAdjacentHTML("beforeend",`
        <div class="prop-group seam-panel">
          <div class="between"><h3>Seam allowance</h3><span class="badge" data-seam-status>Disabled</span></div>
          <label class="checkline"><input type="checkbox" data-seam-enabled> Enable seam allowance</label>
          <div class="field" style="margin-top:8px">
            <label for="seam-default" data-seam-unit-label>Default amount (mm)</label>
            <input id="seam-default" class="control" type="number" min="0" step="0.5" value="10" data-seam-default>
          </div>
          <div class="field" style="margin-top:8px">
            <label for="seam-join">Corner join</label>
            <select id="seam-join" class="control" data-seam-join>
              <option value="miter">Miter</option>
              <option value="bevel">Bevel</option>
              <option value="round">Round</option>
            </select>
          </div>
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn sm" data-seam-show>Hide</button>
            <button type="button" class="btn sm" data-seam-remove>Remove</button>
          </div>
          <p class="tiny muted" data-seam-validation style="margin-top:8px">No seam allowance.</p>
        </div>
        <div class="prop-group">
          <h3>Edge overrides</h3>
          <div class="measurement-list" data-seam-edge-list></div>
        </div>
        <div class="prop-group">
          <div class="row">
            <button type="button" class="btn sm" data-seam-undo>Undo SA</button>
            <button type="button" class="btn sm" data-seam-redo>Redo SA</button>
          </div>
        </div>
      `);
    };
    injectUI();

    const renderPanel=()=>{
      const target=piece();
      if(!target)return;
      const config=configs[target.id];
      if(!config)return;
      root.querySelector("[data-seam-enabled]").checked=config.enabled;
      root.querySelector("[data-seam-default]").value=String(config.defaultAmountMm);
      const calibrated=!!calibration();
      root.querySelector("[data-seam-unit-label]").textContent=calibrated?"Default amount (mm)":"Default amount (model units · preview only)";
      root.querySelector("[data-seam-join]").value=config.joinStyle||"miter";
      root.querySelector("[data-seam-status]").textContent=config.enabled?"Enabled":"Disabled";
      root.querySelector("[data-seam-show]").textContent=config.visible?"Hide":"Show";
      const list=root.querySelector("[data-seam-edge-list]");
      list.innerHTML=(target.edges||[]).map(edge=>{
        const override=config.edgeOverrides[edge.id];
        const enabled=override?override.enabled!==false:true;
        const amount=override?override.amountMm:config.defaultAmountMm;
        return `<div class="measurement-item" data-edge-override="${edge.id}">
          <div class="between"><b class="small">${edge.id}</b><span class="badge ${override?"coral":"good"}">${override?"Overridden":"Default"}</span></div>
          <label class="checkline"><input type="checkbox" data-edge-enabled="${edge.id}" ${enabled?"checked":""}> Enabled</label>
          <div class="field" style="margin-top:7px"><label>Amount (${calibrated?"mm":"model units · preview"})</label><input class="control" type="number" min="0" step="0.5" value="${amount}" data-edge-amount="${edge.id}"></div>
          ${override?`<button type="button" class="btn sm" style="margin-top:6px" data-edge-default="${edge.id}">Restore default</button>`:""}
        </div>`;
      }).join("")||"<div class='tiny muted'>No eligible edges.</div>";
      render();
    };

    root.querySelector("[data-seam-enabled]").addEventListener("change",event=>{
      const target=piece();
      commit("Toggle seam allowance",()=>{configs[target.id].enabled=event.target.checked;});
      setStatus(event.target.checked?"Seam allowance enabled.":"Seam allowance disabled.");
    });
    root.querySelector("[data-seam-default]").addEventListener("change",event=>{
      const value=Number(event.target.value);
      if(!isValidNumber(value)||value<0){setStatus("Invalid seam allowance amount: use a value of 0 or greater.");event.target.value=String(configs[piece().id].defaultAmountMm);renderPanel();return;}
      const target=piece();
      commit("Change default seam allowance",()=>{configs[target.id].defaultAmountMm=value;});
      setStatus(`Default seam allowance set to ${value.toFixed(1)} ${calibration()?"mm":"model units · preview"}.`);
    });
    root.querySelector("[data-seam-join]").addEventListener("change",event=>{
      const target=piece();
      commit("Change seam join",()=>{configs[target.id].joinStyle=event.target.value;});
      setStatus(`${event.target.value} seam join selected.`);
    });
    root.querySelector("[data-seam-show]").addEventListener("click",()=>{
      const target=piece();
      commit("Toggle seam visualization",()=>{configs[target.id].visible=!configs[target.id].visible;});
    });
    root.querySelector("[data-seam-remove]").addEventListener("click",()=>{
      const target=piece();
      commit("Remove seam allowance",()=>{
        configs[target.id]={enabled:false,defaultAmountMm:10,edgeOverrides:{},joinStyle:"miter",visible:true,knownEdgeIds:(target.edges||[]).map(edge=>edge.id)};
      });
      setStatus("Seam allowance removed from selected piece.");
    });

    root.addEventListener("change",event=>{
      if(event.target.matches("[data-edge-amount]")){
        const value=Number(event.target.value);
        if(!isValidNumber(value)||value<0){setStatus("Invalid edge seam amount: use 0 mm or greater.");renderPanel();return;}
        const target=piece(),edgeId=event.target.dataset.edgeAmount;
        commit("Change edge seam allowance",()=>{
          configs[target.id].edgeOverrides[edgeId]={amountMm:value,enabled:configs[target.id].edgeOverrides[edgeId]?.enabled!==false};
        });
        setStatus(`Edge ${edgeId} set to ${value.toFixed(1)} mm.`);
      }
      if(event.target.matches("[data-edge-enabled]")){
        const target=piece(),edgeId=event.target.dataset.edgeEnabled;
        commit("Toggle edge seam allowance",()=>{
          configs[target.id].edgeOverrides[edgeId]={amountMm:configs[target.id].edgeOverrides[edgeId]?.amountMm||configs[target.id].defaultAmountMm,enabled:event.target.checked};
        });
        setStatus(`Edge ${edgeId} seam allowance ${event.target.checked?"enabled":"disabled"}.`);
      }
    });
    root.addEventListener("click",event=>{
      const restore=event.target.closest?.("[data-edge-default]");
      if(restore){
        const target=piece(),edgeId=restore.dataset.edgeDefault;
        commit("Restore edge seam allowance",()=>{delete configs[target.id].edgeOverrides[edgeId];});
        setStatus(`Edge ${edgeId} restored to the default seam allowance.`);
      }
    });
    root.querySelector("[data-seam-undo]").addEventListener("click",undo);
    root.querySelector("[data-seam-redo]").addEventListener("click",redo);

    root.querySelectorAll("[data-piece-select]").forEach(button=>{
      button.addEventListener("click",()=>{
        activePieceId=button.dataset.pieceId;
        activeEdgeId=null;
        renderPanel();
      });
    });
    root.addEventListener("keydown",event=>{
      const editable=event.target.matches("input, textarea, select, [contenteditable='true']");
      if(editable)return;
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"&&!event.shiftKey){event.preventDefault();undo();}
      if((event.ctrlKey||event.metaKey)&&((event.key.toLowerCase()==="y")||(event.shiftKey&&event.key.toLowerCase()==="z"))){event.preventDefault();redo();}
    });

    let lastGeometrySignature="";
    setInterval(()=>{
      try{
        const saved=localStorage.getItem(geometryKey);
        if(saved){
          const parsed=JSON.parse(saved);
          if(parsed?.pieces){
            const signature=JSON.stringify(parsed.pieces);
            if(signature!==lastGeometrySignature){
              lastGeometrySignature=signature;
              model=parsed;
              model.pieces.forEach(target=>{
                target.curves ||= [];
                target.edges ||= [];
                if(!configs[target.id]){
                  configs[target.id]={enabled:false,defaultAmountMm:10,edgeOverrides:{},joinStyle:"miter",visible:true,knownEdgeIds:target.edges.map(edge=>edge.id)};
                }
              });
              reconcile();
              persist();
              renderPanel();
            }
          }
        }
      }catch(_){}
    },500);

    svg.addEventListener("pointerdown",event=>{
      const edgeElement=event.target.closest?.("[data-edge-id]");
      if(!edgeElement)return;
      activeEdgeId=edgeElement.dataset.edgeId;
      setStatus(`Selected edge ${activeEdgeId}. Seam allowance overrides are available in the panel.`);
    });

    reconcile();
    renderPanel();
  });
})();




