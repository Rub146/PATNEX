(() => {
  const geometryKey="patnex-version-b-geometry-v1";
  const featureKey="patnex-version-b-pattern-features-v1";
  const seamKey="patnex-version-b-seam-allowances-v1";
  const gradingKey="patnex-version-b-grading-v1";
  const measurementKey="patnex-version-b-measurements-v1";
  const advancedKey="patnex-version-b-advanced-workflow-v1";

  document.addEventListener("DOMContentLoaded",()=>{
    const root=document.querySelector("[data-screen='pattern-editor']");
    if(!root)return;

    const clone=value=>JSON.parse(JSON.stringify(value));
    const uid=prefix=>`${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`;
    const loadJson=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")||clone(fallback);}catch(_){return clone(fallback);}};
    const persistAdvanced=()=>localStorage.setItem(advancedKey,JSON.stringify(state));
    let state=loadJson(advancedKey,{version:1,groups:[],relationships:[],notes:"",arrangement:{},designNotes:[]});
    state.groups ||= [];state.relationships ||= [];state.arrangement ||= {};state.designNotes ||= [];

    const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
    const setStatus=message=>{
      const status=root.querySelector("[data-tool-status]");
      if(status)status.textContent=message;
    };
    const geometry=()=>window.PATNEX_GEOMETRY_EDITOR;
    const activePiece=()=>{
      const editor=geometry();
      if(!editor)return null;
      const model=editor.getModel();
      return model.pieces.find(piece=>piece.id===editor.getActivePieceId())||model.pieces[0]||null;
    };
    const bounds=piece=>{
      const xs=(piece.vertices||[]).map(vertex=>vertex.x),ys=(piece.vertices||[]).map(vertex=>vertex.y);
      if(!xs.length)return{minX:0,minY:0,maxX:0,maxY:0,width:0,height:0};
      const minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
      return{minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY};
    };

    const transformPoint=(point,mode,axis)=>{
      if(!point)return point;
      return mode==="horizontal"?{...point,y:2*axis-point.y}:{...point,x:2*axis-point.x};
    };

    const mirrorPiece=()=>{
      const editor=geometry();
      const source=activePiece();
      if(!editor||!source){setStatus("Select a pattern piece to mirror.");return;}
      const mode=root.querySelector("[data-mirror-axis]").value;
      const dim=bounds(source);
      const defaultAxis=mode==="horizontal"?dim.minY+dim.height/2:dim.minX+dim.width/2;
      const input=root.querySelector("[data-mirror-position]");
      const axis=Number(input?.value)||defaultAxis;
      editor.commit(`Mirror piece ${source.name}`,model=>{
        const remap=new Map();
        const copy=clone(source);
        copy.id=uid("MIR");
        copy.name=`${source.name} · Mirrored`;
        copy.metadata={...(copy.metadata||{}),sourcePieceId:source.id,mirrored:true,mirrorAxis:mode,mirrorPosition:axis};
        copy.vertices=source.vertices.map(vertex=>{
          const id=`${vertex.id}-M`;
          remap.set(vertex.id,id);
          const transformed=transformPoint(vertex,mode,axis);
          return{...vertex,...transformed,id};
        });
        copy.edges=(source.edges||[]).map(edge=>({...clone(edge),id:`${edge.id}-M`,from:remap.get(edge.from)||edge.from,to:remap.get(edge.to)||edge.to}));
        copy.curves=(source.curves||[]).map(curve=>({...clone(curve),id:`${curve.id}-M`,startVertexId:remap.get(curve.startVertexId)||curve.startVertexId,controlVertexId:remap.get(curve.controlVertexId)||curve.controlVertexId,endVertexId:remap.get(curve.endVertexId)||curve.endVertexId}));
        copy.measurements=(source.measurements||[]).map(measurement=>({...clone(measurement),id:`${measurement.id}-M`,vertexIds:(measurement.vertexIds||[]).map(id=>remap.get(id)||id),edgeId:measurement.edgeId?`${measurement.edgeId}-M`:measurement.edgeId}));
        model.pieces.push(copy);
        const features=loadJson(featureKey,{pieces:{}});
        const sourceFeatures=features.pieces?.[source.id]||{annotations:{},features:[]};
        const mirroredFeatures=clone(sourceFeatures);
        mirroredFeatures.annotations={...(mirroredFeatures.annotations||{}),pieceName:`${sourceFeatures.annotations?.pieceName||source.name} (Mirrored)`,pieceNumber:copy.id};
        mirroredFeatures.features=(mirroredFeatures.features||[]).map(feature=>{
          const next=clone(feature);
          ["apex","left","right","start","end","position"].forEach(key=>{if(next[key])next[key]=transformPoint(next[key],mode,axis);});
          (next.points||[]).forEach((point,index)=>{next.points[index]=transformPoint(point,mode,axis);});
          if(next.edgeId)next.edgeId=`${next.edgeId}-M`;
          return next;
        });
        features.pieces ||= {};
        features.pieces[copy.id]=mirroredFeatures;
        localStorage.setItem(featureKey,JSON.stringify(features));
        const seams=loadJson(seamKey,{configs:{}});
        if(seams.configs?.[source.id]){
          seams.configs[copy.id]=clone(seams.configs[source.id]);
          localStorage.setItem(seamKey,JSON.stringify(seams));
        }
        const grading=loadJson(gradingKey,{rules:{},sizes:[]});
        if(grading.rules?.[source.id]){
          grading.rules[copy.id]=clone(grading.rules[source.id]);
          localStorage.setItem(gradingKey,JSON.stringify(grading));
        }
        const measurementState=loadJson(measurementKey,{});
        if(measurementState.measurements){
          measurementState.measurements=measurementState.measurements.map(measurement=>measurement.pieceId===source.id?{...clone(measurement),id:`${measurement.id}-M`,pieceId:copy.id,vertexIds:(measurement.vertexIds||[]).map(id=>remap.get(id)||id)}:measurement);
          localStorage.setItem(measurementKey,JSON.stringify(measurementState));
        }
      });
      editor.setActivePieceId(editor.getModel().pieces.at(-1)?.id);
      setStatus(`Mirrored piece created: ${source.name} (Mirrored).`);
      renderAdvanced();
    };

    const pointInPolygon=(point,vertices)=>{
      let inside=false;
      for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
        const a=vertices[i],b=vertices[j];
        const intersects=((a.y>point.y)!==(b.y>point.y))&&(point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y||1e-9)+a.x);
        if(intersects)inside=!inside;
      }
      return inside;
    };

    const splitPreview=()=>{
      const source=activePiece();
      if(!source){setStatus("Select a pattern piece to split.");return;}
      const startId=root.querySelector("[data-split-start]").value.trim();
      const endId=root.querySelector("[data-split-end]").value.trim();
      const start=source.vertices.find(vertex=>vertex.id===startId&&vertex.kind==="boundary");
      const end=source.vertices.find(vertex=>vertex.id===endId&&vertex.kind==="boundary");
      if(!start||!end||start.id===end.id){setStatus("Choose two different boundary vertices for the cutting line.");return;}
      const svg=root.querySelector("[data-editor-canvas] svg");
      const existing=svg.querySelector("[data-split-preview]");
      existing?.remove();
      const ns="http://www.w3.org/2000/svg";
      const line=document.createElementNS(ns,"line");
      line.setAttribute("x1",start.x);line.setAttribute("y1",start.y);line.setAttribute("x2",end.x);line.setAttribute("y2",end.y);
      line.setAttribute("stroke","#b34a32");line.setAttribute("stroke-width","4");line.setAttribute("stroke-dasharray","10 7");
      line.setAttribute("data-split-preview","true");
      svg.appendChild(line);
      setStatus(`Split preview ready from ${start.id} to ${end.id}. Confirm or cancel.`);
    };

    const splitPiece=()=>{
      const editor=geometry();
      const source=activePiece();
      if(!editor||!source){setStatus("Select a pattern piece to split.");return;}
      const startId=root.querySelector("[data-split-start]").value.trim();
      const endId=root.querySelector("[data-split-end]").value.trim();
      const boundary=source.vertices.filter(vertex=>vertex.kind==="boundary");
      const startIndex=boundary.findIndex(vertex=>vertex.id===startId);
      const endIndex=boundary.findIndex(vertex=>vertex.id===endId);
      if(startIndex<0||endIndex<0||startIndex===endIndex){setStatus("Choose two valid boundary vertices.");return;}

      const n=boundary.length;
      const sequence1=[],sequence2=[];
      for(let k=startIndex;;k=(k+1)%n){sequence1.push(boundary[k]);if(k===endIndex)break;}
      for(let k=endIndex;;k=(k+1)%n){sequence2.push(boundary[k]);if(k===startIndex)break;}
      if(sequence1.length<3||sequence2.length<3){setStatus("The cutting line does not produce two valid pieces.");return;}

      const ids1=new Set(sequence1.map(vertex=>vertex.id));
      const ids2=new Set(sequence2.map(vertex=>vertex.id));
      const crossingCurves=(source.curves||[]).filter(curve=>
        (ids1.has(curve.startVertexId)||ids1.has(curve.endVertexId)||ids1.has(curve.controlVertexId)) &&
        (ids2.has(curve.startVertexId)||ids2.has(curve.endVertexId)||ids2.has(curve.controlVertexId)) &&
        !(ids1.has(curve.startVertexId)&&ids1.has(curve.controlVertexId)&&ids1.has(curve.endVertexId)) &&
        !(ids2.has(curve.startVertexId)&&ids2.has(curve.controlVertexId)&&ids2.has(curve.endVertexId))
      );
      if(crossingCurves.length){setStatus("Unsupported split: a quadratic curve crosses the cutting line. Create the cut between straight boundary segments.");return;}

      editor.commit(`Split piece ${source.name}`,model=>{
        const createSplit=(sequence,label)=>{
          const piece=clone(source);
          piece.id=uid(label==="A"?"SPLITA":"SPLITB");
          piece.name=`${source.name} · Split ${label}`;
          piece.vertices=sequence.map(vertex=>clone(vertex));
          piece.closed=true;
          piece.curves=(source.curves||[]).filter(curve=>{
            const ids=new Set(sequence.map(vertex=>vertex.id));
            return ids.has(curve.startVertexId)&&ids.has(curve.controlVertexId)&&ids.has(curve.endVertexId);
          }).map(curve=>clone(curve));
          piece.edges=[];
          sequence.forEach((vertex,index)=>{
            const next=sequence[(index+1)%sequence.length];
            const curve=piece.curves.find(item=>(item.startVertexId===vertex.id&&item.endVertexId===next.id)||(item.startVertexId===next.id&&item.endVertexId===vertex.id));
            piece.edges.push({id:`${source.id}-${piece.id}-E-${index+1}`,from:vertex.id,to:next.id,type:curve?"curve":"line"});
          });
          piece.metadata={...(source.metadata||{}),sourcePieceId:source.id,splitPiece:label,splitLine:[startId,endId]};
          piece.measurements=[];
          return piece;
        };
        const pieceA=createSplit(sequence1,"A"),pieceB=createSplit(sequence2,"B");
        model.pieces=model.pieces.filter(piece=>piece.id!==source.id);
        model.pieces.push(pieceA,pieceB);
        const features=loadJson(featureKey,{pieces:{}});
        const sourceFeatures=features.pieces?.[source.id]||{annotations:{},features:[]};
        features.pieces ||= {};
        [pieceA,pieceB].forEach(piece=>{
          const copy=clone(sourceFeatures);
          copy.annotations={...(copy.annotations||{}),pieceName:`${sourceFeatures.annotations?.pieceName||source.name} · Split ${piece.metadata.splitPiece}`,pieceNumber:piece.id};
          copy.features=(copy.features||[]).filter(feature=>{
            if(feature.position)return pointInPolygon(feature.position,piece.vertices);
            if(feature.apex)return pointInPolygon(feature.apex,piece.vertices);
            if(feature.start&&feature.end)return pointInPolygon(feature.start,piece.vertices)||pointInPolygon(feature.end,piece.vertices);
            return true;
          });
          features.pieces[piece.id]=copy;
        });
        delete features.pieces[source.id];
        localStorage.setItem(featureKey,JSON.stringify(features));

        const seams=loadJson(seamKey,{configs:{}});
        const sourceSeam=seams.configs?.[source.id];
        delete seams.configs[source.id];
        if(sourceSeam){seams.configs[pieceA.id]=clone(sourceSeam);seams.configs[pieceB.id]=clone(sourceSeam);}
        else{seams.configs[pieceA.id]={enabled:false,defaultAmountMm:0,edgeOverrides:{}};seams.configs[pieceB.id]={enabled:false,defaultAmountMm:0,edgeOverrides:{}};}
        localStorage.setItem(seamKey,JSON.stringify(seams));

        const grading=loadJson(gradingKey,{rules:{},sizes:[]});
        const sourceRules=grading.rules?.[source.id]||{};
        [pieceA,pieceB].forEach(piece=>{
          const ids=new Set(piece.vertices.map(vertex=>vertex.id));
          const reconciled={};
          Object.entries(sourceRules).forEach(([vertexId,sizeRules])=>{
            if(ids.has(vertexId))reconciled[vertexId]=clone(sizeRules);
          });
          grading.rules ||= {};
          grading.rules[piece.id]=reconciled;
        });
        delete grading.rules[source.id];
        localStorage.setItem(gradingKey,JSON.stringify(grading));

        const measurementState=loadJson(measurementKey,{measurements:[],constraints:[],calibration:null});
        const copiedMeasurements=[];
        (measurementState.measurements||[]).forEach(measurement=>{
          if(measurement.pieceId===source.id){
            [pieceA,pieceB].forEach(piece=>{
              const ids=new Set(piece.vertices.map(vertex=>vertex.id));
              const vertexIds=(measurement.vertexIds||[]).filter(id=>ids.has(id));
              if(vertexIds.length===2)copiedMeasurements.push({...clone(measurement),id:`${measurement.id}-${piece.metadata.splitPiece}`,pieceId:piece.id,vertexIds});
            });
          }else{
            copiedMeasurements.push(measurement);
          }
        });
        measurementState.measurements=copiedMeasurements;
        localStorage.setItem(measurementKey,JSON.stringify(measurementState));

        state.relationships=state.relationships.map(rel=>{
          if(rel.pieceA===source.id||rel.pieceB===source.id)return{...rel,broken:true,reason:"Source piece split"};
          return rel;
        });
      });
      root.querySelector("[data-editor-canvas] svg [data-split-preview]")?.remove();
      persistAdvanced();
      editor.setActivePieceId(editor.getModel().pieces.find(piece=>piece.metadata?.sourcePieceId===source.id&&piece.metadata?.splitPiece==="A")?.id);
      setStatus(`Split completed. ${source.name} remains available in undo/redo history.`);
      renderAdvanced();
    };

    const edgeLength=(piece,edge)=>{
      const from=piece.vertices.find(vertex=>vertex.id===edge.from);
      const to=piece.vertices.find(vertex=>vertex.id===edge.to);
      if(!from||!to)return null;
      const curve=(piece.curves||[]).find(curve=>(
        (curve.startVertexId===edge.from&&curve.endVertexId===edge.to)||
        (curve.startVertexId===edge.to&&curve.endVertexId===edge.from)
      ));
      if(!curve)return Math.hypot(to.x-from.x,to.y-from.y);
      const control=piece.vertices.find(vertex=>vertex.id===curve.controlVertexId);
      if(!control)return Math.hypot(to.x-from.x,to.y-from.y);
      let length=0,last=from;
      for(let index=1;index<=20;index++){
        const t=index/20;
        const point={
          x:(1-t)*(1-t)*from.x+2*(1-t)*t*control.x+t*t*to.x,
          y:(1-t)*(1-t)*from.y+2*(1-t)*t*control.y+t*t*to.y
        };
        length+=Math.hypot(point.x-last.x,point.y-last.y);last=point;
      }
      return length;
    };

    const compareSeams=()=>{
      const model=geometry()?.getModel();
      if(!model){setStatus("Geometry editor is unavailable.");return;}
      const pieceAId=root.querySelector("[data-seam-piece-a]").value;
      const pieceBId=root.querySelector("[data-seam-piece-b]").value;
      const edgeAId=root.querySelector("[data-seam-edge-a]").value;
      const edgeBId=root.querySelector("[data-seam-edge-b]").value;
      const pieceA=model.pieces.find(piece=>piece.id===pieceAId),pieceB=model.pieces.find(piece=>piece.id===pieceBId);
      const edgeA=pieceA?.edges.find(edge=>edge.id===edgeAId),edgeB=pieceB?.edges.find(edge=>edge.id===edgeBId);
      if(!pieceA||!pieceB||pieceA.id===pieceB.id||!edgeA||!edgeB){setStatus("Select two edges belonging to different pieces.");return;}
      const lengthA=edgeLength(pieceA,edgeA),lengthB=edgeLength(pieceB,edgeB);
      if(lengthA===null||lengthB===null){setStatus("One or both edge lengths are unavailable.");return;}
      const difference=Math.abs(lengthA-lengthB);
      const percentage=difference/(Math.max(lengthA,lengthB)||1)*100;
      const compatibility=percentage<=5?"Compatible":percentage<=15?"Needs review":"Mismatch";
      const relationship={
        id:uid("SEAM"),pieceA:pieceA.id,edgeA:edgeA.id,pieceB:pieceB.id,edgeB:edgeB.id,
        lengthA,lengthB,difference,percentage,compatibility,broken:false,reason:""
      };
      state.relationships.push(relationship);
      persistAdvanced();
      setStatus(`${compatibility}: ${lengthA.toFixed(1)} vs ${lengthB.toFixed(1)} SVG units · difference ${difference.toFixed(1)} (${percentage.toFixed(1)}%).`);
      renderAdvanced();
    };

    const relationStatus=()=>{
      const model=geometry()?.getModel();
      if(!model)return[];
      return state.relationships.map(rel=>{
        const pieceA=model.pieces.find(piece=>piece.id===rel.pieceA);
        const pieceB=model.pieces.find(piece=>piece.id===rel.pieceB);
        const edgeA=pieceA?.edges.find(edge=>edge.id===rel.edgeA);
        const edgeB=pieceB?.edges.find(edge=>edge.id===rel.edgeB);
        if(!pieceA||!pieceB||!edgeA||!edgeB)return{...rel,broken:true,reason:"Piece or edge reference missing"};
        const lengthA=edgeLength(pieceA,edgeA),lengthB=edgeLength(pieceB,edgeB);
        if(lengthA!==rel.lengthA||lengthB!==rel.lengthB)return{...rel,broken:true,reason:"Associated edge geometry changed"};
        return {...rel,broken:false,reason:""};
      });
    };

    const createGroup=()=>{
      const editor=geometry(),piece=activePiece();
      if(!editor||!piece){setStatus("Select a piece to group.");return;}
      const name=root.querySelector("[data-group-name]").value.trim();
      if(!name){setStatus("Enter a group name.");return;}
      const existing=state.groups.find(group=>group.name===name);
      if(existing){
        if(!existing.pieceIds.includes(piece.id))existing.pieceIds.push(piece.id);
      }else{
        state.groups.push({id:uid("GRP"),name,visible:true,pieceIds:[piece.id]});
      }
      persistAdvanced();renderAdvanced();setStatus(`Piece added to ${name}.`);
    };

    const alignLayout=(direction)=>{
      const piece=activePiece();
      if(!piece){setStatus("Select a piece for layout alignment.");return;}
      const targetBounds=piece?bounds(piece):null;
      const offset=state.arrangement[piece.id]||{x:0,y:0};
      if(direction==="left")offset.x=0;
      if(direction==="right")offset.x=200-targetBounds.width;
      if(direction==="top")offset.y=0;
      if(direction==="bottom")offset.y=200-targetBounds.height;
      if(direction==="spread")offset.x+=40;
      state.arrangement[piece.id]=offset;
      persistAdvanced();applyLayout();renderAdvanced();setStatus(`Visual layout ${direction} applied; physical geometry unchanged.`);
    };

    const addNote=()=>{
      const note=root.querySelector("[data-workflow-note]").value.trim();
      if(!note){setStatus("Enter a workflow note.");return;}
      state.designNotes.push({id:uid("NOTE"),pieceId:activePiece()?.id||null,text:note,createdAt:new Date().toISOString()});
      persistAdvanced();root.querySelector("[data-workflow-note]").value="";
      renderAdvanced();setStatus("Pattern development note saved.");
    };

    const applyLayout=()=>{
      const layer=root?.querySelector("[data-geometry-layer]");
      const piece=activePiece();
      if(!layer||!piece)return;
      const offset=state.arrangement[piece.id]||{x:0,y:0};
      layer.style.transform=`translate(${offset.x}px, ${offset.y}px)`;
      layer.style.transformBox="fill-box";
      layer.style.transformOrigin="0 0";
      const hiddenIds=new Set(state.groups.filter(group=>!group.visible).flatMap(group=>group.pieceIds||[]));
      root.querySelectorAll(".editor-pieces [data-piece-id]").forEach(button=>{
        button.style.display=hiddenIds.has(button.dataset.pieceId)?"none":"";
      });
    };

    const refreshSelectors=()=>{
      const model=geometry()?.getModel();
      if(!model)return;
      const pieceOptions=model.pieces.map(piece=>`<option value="${esc(piece.id)}">${esc(piece.name)} · ${esc(piece.id)}</option>`).join("");
      ["[data-seam-piece-a]","[data-seam-piece-b]"].forEach(selector=>{
        const select=root.querySelector(selector);
        if(select&&select.innerHTML!==pieceOptions)select.innerHTML=pieceOptions;
      });
      const pieceA=model.pieces.find(piece=>piece.id===root.querySelector("[data-seam-piece-a]").value)||model.pieces[0];
      const pieceB=model.pieces.find(piece=>piece.id===root.querySelector("[data-seam-piece-b]").value)||model.pieces[1]||model.pieces[0];
      const edgeOptions=piece=>piece?.edges.map(edge=>`<option value="${esc(edge.id)}">${esc(edge.id)} · ${edge.type||"line"}</option>`).join("")||"";
      const edgeA=root.querySelector("[data-seam-edge-a]");
      const edgeB=root.querySelector("[data-seam-edge-b]");
      if(edgeA)edgeA.innerHTML=edgeOptions(pieceA);
      if(edgeB)edgeB.innerHTML=edgeOptions(pieceB);
    };

    const renderAdvanced=()=>{
      refreshSelectors();
      const current=activePiece();
      const splitStart=root.querySelector("[data-split-start]");
      const splitEnd=root.querySelector("[data-split-end]");
      if(splitStart&&splitEnd&&current){
        const boundary=current.vertices.filter(vertex=>vertex.kind==="boundary");
        const options=boundary.map(vertex=>`<option value="${esc(vertex.id)}">${esc(vertex.id)} · ${vertex.x.toFixed(1)},${vertex.y.toFixed(1)}</option>`).join("");
        if(!splitStart.innerHTML)splitStart.innerHTML=options;
        if(!splitEnd.innerHTML)splitEnd.innerHTML=options;
      }
      const relContainer=root.querySelector("[data-seam-relationships]");
      if(relContainer){
        const statuses=relationStatus();
        relContainer.innerHTML=statuses.length?statuses.map(rel=>`<div class="advanced-row ${rel.broken?"broken":""}"><span><b>${esc(rel.compatibility||"Relationship")}</b><small>${esc(rel.pieceA)} / ${esc(rel.edgeA)} ↔ ${esc(rel.pieceB)} / ${esc(rel.edgeB)}</small>${rel.broken?`<small class="muted">${esc(rel.reason)}</small>`:`<small>${rel.lengthA.toFixed(1)} vs ${rel.lengthB.toFixed(1)} units · ${rel.percentage.toFixed(1)}%</small>`}</span><button type="button" class="btn sm" data-remove-seam="${esc(rel.id)}">Remove</button></div>`).join(""):"<div class='tiny muted'>No seam relationships defined.</div>";
      }
      const groups=root.querySelector("[data-piece-groups]");
      if(groups){
        groups.innerHTML=state.groups.length?state.groups.map(group=>`<div class="advanced-row"><span><b>${esc(group.name)}</b><small>${group.pieceIds.length} piece${group.pieceIds.length===1?"":"s"} · ${group.visible?"Visible":"Hidden"}</small></span><span class="row"><button type="button" class="btn sm" data-group-toggle="${esc(group.id)}">${group.visible?"Hide":"Show"}</button><button type="button" class="btn sm" data-group-remove="${esc(group.id)}">Ungroup</button></span></div>`).join(""):"<div class='tiny muted'>No piece groups created.</div>";
      }
      const notes=root.querySelector("[data-design-notes]");
      if(notes){
        const pieceId=current?.id;
        const filtered=state.designNotes.filter(note=>!pieceId||!note.pieceId||note.pieceId===pieceId);
        notes.innerHTML=filtered.length?filtered.map(note=>`<div class="advanced-note">${esc(note.text)}<small>${esc(new Date(note.createdAt).toLocaleString())}</small></div>`).join(""):"<div class='tiny muted'>No development notes.</div>";
      }
      applyLayout();
    };

    const workbar=root.querySelector(".workbar");
    workbar?.insertAdjacentHTML("beforeend",`
      <button type="button" class="btn sm" data-advanced-toggle>Advanced workflow</button>
    `);
    const inspector=root.querySelector(".properties");
    inspector?.insertAdjacentHTML("beforeend",`
      <div class="prop-group advanced-panel" data-advanced-panel>
        <h3>Advanced Pattern Workflow</h3>
        <div class="advanced-section">
          <b class="small">Mirror piece</b>
          <div class="two">
            <select class="control" data-mirror-axis><option value="vertical">Across vertical axis</option><option value="horizontal">Across horizontal axis</option></select>
            <input class="control" type="number" step="1" data-mirror-position placeholder="Axis position (optional)">
          </div>
          <button type="button" class="btn sm" data-mirror-piece>Mirror active piece</button>
        </div>
        <div class="advanced-section">
          <b class="small">Supported split preview</b>
          <div class="two"><select class="control" data-split-start></select><select class="control" data-split-end></select></div>
          <div class="row"><button type="button" class="btn sm" data-split-preview>Preview cutting line</button><button type="button" class="btn primary sm" data-split-confirm>Confirm split</button></div>
          <small class="tiny muted">Straight boundary vertices only. Curves crossing the cut are rejected.</small>
        </div>
        <div class="advanced-section">
          <b class="small">Seam comparison</b>
          <div class="two"><select class="control" data-seam-piece-a></select><select class="control" data-seam-piece-b></select></div>
          <div class="two"><select class="control" data-seam-edge-a></select><select class="control" data-seam-edge-b></select></div>
          <button type="button" class="btn sm" data-seam-compare>Compare & save relationship</button>
          <div data-seam-relationships></div>
        </div>
        <div class="advanced-section">
          <b class="small">Piece organization</b>
          <div class="row"><input class="control" data-group-name placeholder="Group name"><button type="button" class="btn sm" data-create-group>Add active piece</button></div>
          <div data-piece-groups></div>
          <div class="row"><button type="button" class="btn sm" data-align-layout="left">Align left</button><button type="button" class="btn sm" data-align-layout="top">Align top</button><button type="button" class="btn sm" data-align-layout="spread">Spread +</button></div>
        </div>
        <div class="advanced-section">
          <b class="small">Development notes</b>
          <textarea class="control" data-workflow-note placeholder="Add a note for the active piece"></textarea>
          <button type="button" class="btn sm" data-add-note>Add note</button>
          <div data-design-notes></div>
        </div>
      </div>
    `);

    root.addEventListener("click",event=>{
      if(event.target.closest("[data-advanced-toggle]"))root.querySelector("[data-advanced-panel]")?.classList.toggle("is-collapsed");
      if(event.target.closest("[data-mirror-piece]"))mirrorPiece();
      if(event.target.closest("[data-split-preview]"))splitPreview();
      if(event.target.closest("[data-split-confirm]"))splitPiece();
      if(event.target.closest("[data-seam-compare]"))compareSeams();
      if(event.target.closest("[data-create-group]"))createGroup();
      if(event.target.closest("[data-add-note]"))addNote();
      const align=event.target.closest("[data-align-layout]");
      if(align)alignLayout(align.dataset.alignLayout);
      const remove=event.target.closest("[data-remove-seam]");
      if(remove){state.relationships=state.relationships.filter(rel=>rel.id!==remove.dataset.removeSeam);persistAdvanced();renderAdvanced();setStatus("Seam relationship removed.");}
      const toggle=event.target.closest("[data-group-toggle]");
      if(toggle){const group=state.groups.find(item=>item.id===toggle.dataset.groupToggle);if(group){group.visible=!group.visible;persistAdvanced();renderAdvanced();setStatus(`Group ${group.visible?"shown":"hidden"}.`);} }
      const ungroup=event.target.closest("[data-group-remove]");
      if(ungroup){state.groups=state.groups.filter(item=>item.id!==ungroup.dataset.groupRemove);persistAdvanced();renderAdvanced();setStatus("Piece group removed.");}
    });

    root.addEventListener("change",event=>{
      if(event.target.matches("[data-mirror-axis]")){
        const source=activePiece();
        if(source){
          const dim=bounds(source);
          root.querySelector("[data-mirror-position]").value=event.target.value==="horizontal"?String(dim.minY+dim.height/2):String(dim.minX+dim.width/2);
        }
      }
      if(event.target.matches("[data-seam-piece-a],[data-seam-piece-b]"))refreshSelectors();
    });

    setTimeout(()=>{
      renderAdvanced();
      const interval=setInterval(()=>applyLayout(),500);
      window.addEventListener("beforeunload",()=>clearInterval(interval));
    },100);
  });
})();
