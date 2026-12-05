(() => {
  const geometryKey="patnex-version-b-geometry-v1";
  const measurementKey="patnex-version-b-measurements-v1";
  const gradingKey="patnex-version-b-grading-v1";
  const seamKey="patnex-version-b-seam-allowances-v1";
  const featureKey="patnex-version-b-pattern-features-v1";
  const settingsKey="patnex-version-b-export-settings-v1";
  const ns="http://www.w3.org/2000/svg";

  document.addEventListener("DOMContentLoaded",()=>{
    const root=document.querySelector("[data-screen='export-print']");
    if(!root)return;

    const clone=value=>JSON.parse(JSON.stringify(value));
    const loadJson=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")||clone(fallback);}catch(_){return clone(fallback);}};
    const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
    let geometry=loadJson(geometryKey,{pieces:[]});
    let measurement=loadJson(measurementKey,{calibration:null,measurementPreferences:{displayUnit:"mm"}});
    let grading=loadJson(gradingKey,{baseSize:"M",activeSize:"M",sizes:[{label:"M",visible:true,base:true}],rules:{}});
    let seams=loadJson(seamKey,{configs:{}});
    let featureState=loadJson(featureKey,{pieces:{}});
    const active=window.PATNEX_PROJECTS?.activeProject?.();
    const projectSelect=root.querySelector("[data-export-project-select]");
    if(projectSelect&&window.PATNEX_PROJECTS){
      const projects=window.PATNEX_PROJECTS.loadRegistry()?.projects||[];
      projectSelect.innerHTML=projects.map(project=>`<option value="${esc(project.id)}">${esc(project.name||"Untitled project")}</option>`).join("");
      projectSelect.value=active?.id||projects[0]?.id||"";
      projectSelect.addEventListener("change",()=>{
        if(projectSelect.value&&window.PATNEX_PROJECTS.openProject(projectSelect.value))window.location.reload();
      });
    }
    let settings=loadJson(settingsKey,{format:"svg",pieceRange:"all",selectedPiece:"",size:"",paper:"a4",overlap:10,tiled:true,seam:true,features:true,labels:true,measurements:true,annotations:true,scale:100});
    if(active?.data?.[settingsKey]){
      settings={...settings,...(typeof active.data[settingsKey]==="string"?JSON.parse(active.data[settingsKey]):active.data[settingsKey])};
      localStorage.setItem(settingsKey,JSON.stringify(settings));
    }
    geometry=geometry?.pieces?geometry:{pieces:[]};
    const pieces=geometry.pieces||[];
    const calibration=measurement?.calibration?.scaleMmPerModelUnit>0?measurement.calibration:(geometry.calibration?.scaleMmPerModelUnit>0?geometry.calibration:null);
    const sizeLabels=grading?.sizes?.map(size=>size.label).filter(Boolean)||[grading?.baseSize||"M"];

    const persist=()=>{
      localStorage.setItem(settingsKey,JSON.stringify(settings));
      window.PATNEX_PROJECTS?.saveActiveProject?.();
    };
    const derived=(piece,sizeLabel)=>{
      if(!piece||sizeLabel===grading.baseSize)return clone(piece);
      const rules=grading.rules?.[piece.id]||{};
      const result=clone(piece);
      result.id=`${piece.id}-${sizeLabel}`;
      result.name=`${piece.name} · ${sizeLabel}`;
      const vertexMap=new Map();
      result.vertices=piece.vertices.map(vertex=>{
        const rule=rules[vertex.id]?.[sizeLabel]||{};
        const derivedId=`${vertex.id}-${sizeLabel}`;
        vertexMap.set(vertex.id,derivedId);
        return{...clone(vertex),id:derivedId,x:vertex.x+(Number(rule.dx)||0),y:vertex.y+(Number(rule.dy)||0)};
      });
      result.edges=(piece.edges||[]).map(edge=>({...clone(edge),id:`${edge.id}-${sizeLabel}`,from:vertexMap.get(edge.from)||`${edge.from}-${sizeLabel}`,to:vertexMap.get(edge.to)||`${edge.to}-${sizeLabel}`}));
      result.curves=(piece.curves||[]).map(curve=>({...clone(curve),id:`${curve.id}-${sizeLabel}`,startVertexId:vertexMap.get(curve.startVertexId)||`${curve.startVertexId}-${sizeLabel}`,controlVertexId:vertexMap.get(curve.controlVertexId)||`${curve.controlVertexId}-${sizeLabel}`,endVertexId:vertexMap.get(curve.endVertexId)||`${curve.endVertexId}-${sizeLabel}`}));
      const dxValues=result.vertices.map((vertex,index)=>vertex.x-(piece.vertices[index]?.x||vertex.x));
      const dyValues=result.vertices.map((vertex,index)=>vertex.y-(piece.vertices[index]?.y||vertex.y));
      const avg=(values)=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0;
      result.metadata={...(piece.metadata||{}),gradedSize:sizeLabel,baseSize:grading.baseSize,gradeDx:avg(dxValues),gradeDy:avg(dyValues)};
      return result;
    };

    const getDimensions=(target)=>{
      const points=target.vertices||[];
      if(!points.length)return{minX:0,minY:0,maxX:1,maxY:1,width:1,height:1};
      const xs=points.map(point=>point.x),ys=points.map(point=>point.y);
      const minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
      return{minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY};
    };

    const seamOffset=(target)=>{
      if(!settings.seam||!calibration)return[];
      const sourceId=target.metadata?.baseId
        ||(target.metadata?.gradedSize&&target.id.endsWith(`-${target.metadata.gradedSize}`)
          ?target.id.slice(0,-(target.metadata.gradedSize.length+1))
          :target.id);
      const baseId=pieces.find(piece=>piece.id===sourceId)?.id||sourceId;
      const config=seams.configs?.[baseId];
      if(!config?.enabled)return[];
      if(!target.closed||target.vertices.length<3)return[];
      const boundary=target.vertices.filter(vertex=>vertex.kind==="boundary");
      if(boundary.length<3)return[];
      const area=boundary.reduce((sum,vertex,index)=>{const next=boundary[(index+1)%boundary.length];return sum+vertex.x*next.y-next.x*vertex.y},0);
      const ccw=area>=0;
      const points=[];
      boundary.forEach((from,index)=>{
        const to=boundary[(index+1)%boundary.length];
        const edge=target.edges?.find(item=>(item.from===from.id&&item.to===to.id)||(item.to===from.id&&item.from===to.id));
        let amount=config.defaultAmountMm;
        if(edge){
          const override=config.edgeOverrides?.[edge.id]||config.edgeOverrides?.[edge.id.replace(/-[^-]+$/,"")];
          if(override)amount=override.enabled===false?0:Number(override.amountMm);
        }
        amount=Number(amount)||0;
        const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
        const tangent={x:dx/length,y:dy/length};
        const normal=ccw?{x:tangent.y,y:-tangent.x}:{x:-tangent.y,y:tangent.x};
        const distance=amount/calibration.scaleMmPerModelUnit;
        points.push({x:from.x+normal.x*distance,y:from.y+normal.y*distance});
      });
      return points;
    };

    const pieceBoundary=target=>{
      let path="";
      const vertices=target.vertices||[];
      (target.curves||[]).length;
      const curves=new Map((target.curves||[]).map(curve=>[`${curve.startVertexId}:${curve.endVertexId}`,curve]));
      if(target.closed&&vertices.length>=3){
        for(let i=0;i<vertices.length;i++){
          const a=vertices[i],b=vertices[(i+1)%vertices.length];
          const curve=curves.get(`${a.id}:${b.id}`)||curves.get(`${b.id}:${a.id}`);
          if(i===0)path+=`M ${a.x} ${a.y} `;
          if(curve){
            const control=vertices.find(vertex=>vertex.id===curve.controlVertexId);
            if(control)path+=`Q ${control.x} ${control.y} ${b.x} ${b.y} `;
            else path+=`L ${b.x} ${b.y} `;
          }else path+=`L ${b.x} ${b.y} `;
        }
        path+="Z";
      }else{
        vertices.forEach((vertex,index)=>{path+=`${index?"L":"M"} ${vertex.x} ${vertex.y} `});
      }
      return path;
    };

    const escapeXml=esc;
    const featureSvg=(target)=>{
      if(!settings.features)return[];
      const sourceId=target.id.includes("-")&&target.metadata?.gradedSize?target.id.slice(0,target.id.lastIndexOf("-")):target.id;
      const state=featureState.pieces?.[sourceId]||featureState.pieces?.[target.id]||{annotations:{},features:[]};
      const output=[];
      const gradeDx=Number(target.metadata?.gradeDx)||0;
      const gradeDy=Number(target.metadata?.gradeDy)||0;
      if((gradeDx||gradeDy)&&target.metadata?.gradedSize)output.push(`<g class="graded-features" transform="translate(${gradeDx} ${gradeDy})">`);
      (state.features||[]).filter(feature=>feature.visible!==false).forEach(feature=>{
        if(feature.type==="dart")output.push(`<g class="dart"><path d="M ${feature.apex.x} ${feature.apex.y} L ${feature.left.x} ${feature.left.y} M ${feature.apex.x} ${feature.apex.y} L ${feature.right.x} ${feature.right.y} M ${feature.left.x} ${feature.left.y} L ${feature.right.x} ${feature.right.y}" fill="none" stroke="#8a5a1e" stroke-width="1.5"/>${settings.labels?`<text x="${feature.apex.x}" y="${feature.apex.y-8}" class="label">${escapeXml(feature.label||"Dart")}</text>`:""}</g>`);
        if(feature.type==="notch"){
          const edge=target.edges?.find(item=>item.id===feature.edgeId)||target.edges?.find(item=>item.id===feature.edgeId?.replace(/-[^-]+$/,""));
          const from=edge?target.vertices.find(vertex=>vertex.id===edge.from):null;
          const to=edge?target.vertices.find(vertex=>vertex.id===edge.to):null;
          if(from&&to){
            const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
            const position=Number(feature.position)||0.5;
            const base={x:from.x+dx*position,y:from.y+dy*position};
            const normal={x:-dy/length,y:dx/length};
            const depth=Number(feature.depth)||12;
            output.push(`<g class="notch"><line x1="${base.x}" y1="${base.y}" x2="${base.x+normal.x*depth}" y2="${base.y+normal.y*depth}" stroke="#a44732" stroke-width="2"/>${feature.notchType==="double"?`<line x1="${base.x-5}" y1="${base.y}" x2="${base.x-5+normal.x*depth}" y2="${base.y+normal.y*depth}" stroke="#a44732" stroke-width="2"/>`:""}</g>`);
          }
        }
        if(feature.type==="grainline")output.push(`<g class="grainline"><line x1="${feature.start.x}" y1="${feature.start.y}" x2="${feature.end.x}" y2="${feature.end.y}" stroke="#54765a" stroke-width="2" stroke-dasharray="8 5"/>${settings.labels?`<text x="${(feature.start.x+feature.end.x)/2}" y="${(feature.start.y+feature.end.y)/2-8}" class="label">${escapeXml(feature.label||"GRAIN")}</text>`:""}</g>`);
        if(feature.type==="fold-line")output.push(`<g class="fold-line"><line x1="${feature.start.x}" y1="${feature.start.y}" x2="${feature.end.x}" y2="${feature.end.y}" stroke="#54765a" stroke-width="2" stroke-dasharray="14 5 3 5"/>${settings.labels?`<text x="${(feature.start.x+feature.end.x)/2}" y="${(feature.start.y+feature.end.y)/2-8}" class="label">${escapeXml(feature.label||"FOLD")}</text>`:""}</g>`);
        if(feature.type==="internal-line")output.push(`<g class="internal-line"><polyline points="${(feature.points||[]).map(point=>`${point.x},${point.y}`).join(" ")}" fill="none" stroke="#77736c" stroke-width="1.5" stroke-dasharray="6 4"/>${settings.labels&&feature.label?`<text x="${feature.points?.[0]?.x||0}" y="${(feature.points?.[0]?.y||0)-8}" class="label">${escapeXml(feature.label)}</text>`:""}</g>`);
        if(feature.type==="marking-point")output.push(`<g class="marking-point"><circle cx="${feature.position.x}" cy="${feature.position.y}" r="6" fill="#fffefa" stroke="#242321" stroke-width="2"/>${settings.labels&&feature.label?`<text x="${feature.position.x+9}" y="${feature.position.y-8}" class="label">${escapeXml(feature.label)}</text>`:""}</g>`);
      });
      if((gradeDx||gradeDy)&&target.metadata?.gradedSize)output.push("</g>");
      if(settings.annotations&&state.annotations){
        const a=state.annotations;
        output.push(`<g class="annotations">${settings.labels&&a.pieceName?`<text x="0" y="0" class="annotation-name">${escapeXml(a.pieceName)}</text>`:""}${settings.measurements&&a.note?`<text x="0" y="14" class="annotation-note">${escapeXml(a.note)}</text>`:""}`);
        output.push("</g>");
      }
      return output;
    };

    const exportBounds=(target)=>{
      const points=(target.vertices||[]).map(vertex=>({x:vertex.x,y:vertex.y}));
      (target.curves||[]).forEach(curve=>{
        const control=(target.vertices||[]).find(vertex=>vertex.id===curve.controlVertexId);
        if(control)points.push({x:control.x,y:control.y});
      });
      seamOffset(target).forEach(point=>points.push(point));
      if(settings.features){
        const sourceId=target.id.includes("-")&&target.metadata?.gradedSize?target.id.slice(0,target.id.lastIndexOf("-")):target.id;
        const state=featureState.pieces?.[sourceId]||featureState.pieces?.[target.id]||{annotations:{},features:[]};
        const dx=Number(target.metadata?.gradeDx)||0,dy=Number(target.metadata?.gradeDy)||0;
        const add=point=>points.push({x:point.x+dx,y:point.y+dy});
        (state.features||[]).filter(feature=>feature.visible!==false).forEach(feature=>{
          if(feature.apex)add(feature.apex);
          if(feature.left)add(feature.left);
          if(feature.right)add(feature.right);
          if(feature.start)add(feature.start);
          if(feature.end)add(feature.end);
          (feature.points||[]).forEach(add);
          if(feature.position)add(feature.position);
        });
      }
      if(!points.length)return{minX:0,minY:0,maxX:1,maxY:1,width:1,height:1};
      const xs=points.map(point=>point.x),ys=points.map(point=>point.y);
      const minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
      return{minX,minY,maxX,maxY,width:maxX-minX,height:maxY-minY};
    };

    const buildStandaloneSvg=(target)=>{
      const dim=exportBounds(target);
      const seamPoints=seamOffset(target);
      const seamXs=seamPoints.map(point=>point.x),seamYs=seamPoints.map(point=>point.y);
      const renderMinX=seamPoints.length?Math.min(dim.minX,...seamXs):dim.minX;
      const renderMinY=seamPoints.length?Math.min(dim.minY,...seamYs):dim.minY;
      const renderMaxX=seamPoints.length?Math.max(dim.maxX,...seamXs):dim.maxX;
      const renderMaxY=seamPoints.length?Math.max(dim.maxY,...seamYs):dim.maxY;
      const padding=20;
      const width=renderMaxX-renderMinX+padding*2,height=renderMaxY-renderMinY+padding*2;
      const scale=calibration?.scaleMmPerModelUnit||null;
      const physicalWidth=scale?width*scale:width;
      const physicalHeight=scale?height*scale:height;
      const physicalUnit=scale?"mm":"";
      const transform=`translate(${padding-renderMinX} ${padding-renderMinY})`;
      const offset=seamPoints;
      const offsetMarkup=offset.length?`<polygon class="seam-allowance" points="${offset.map(point=>`${point.x},${point.y}`).join(" ")}" fill="none" stroke="#bd583d" stroke-width="1.5" stroke-dasharray="5 4"/>`:"";
      const label=target.name||target.id;
      const rootLabel=settings.labels?`<text x="${padding}" y="${padding-7}" class="piece-label" font-size="14">${escapeXml(label)}</text>`:"";
      return`<svg xmlns="${ns}" width="${physicalWidth}${physicalUnit}" height="${physicalHeight}${physicalUnit}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}" data-patnex-scale="${scale||0}"><defs><style>.piece-label,.annotation-name{font-family:Arial,sans-serif;font-weight:bold;fill:#242321}.annotation-note,.label{font-family:Arial,sans-serif;font-size:10px;fill:#77736c}.boundary{fill:#fffefa;stroke:#242321;stroke-width:2}.seam-allowance{vector-effect:non-scaling-stroke}</style></defs><g transform="${transform}">${rootLabel}<path class="boundary" d="${pieceBoundary(target)}"/>${offsetMarkup}${featureSvg(target).join("")}</g></svg>`;
    };

    const buildAllPiecesSvg=(targets)=>{
      if(!targets.length)return "";
      const scale=calibration?.scaleMmPerModelUnit||null;
      const gapModel=scale?80/scale:80;
      let cursor=0;
      const groups=[];
      targets.forEach((target,index)=>{
        const dim=exportBounds(target);
        const transform=`translate(${cursor-dim.minX} ${40-dim.minY})`;
        const offset=seamOffset(target);
        const offsetMarkup=offset.length?`<polygon class="seam-allowance" points="${offset.map(point=>`${point.x},${point.y}`).join(" ")}" fill="none" stroke="#bd583d" stroke-width="1.5" stroke-dasharray="5 4"/>`:"";
        groups.push(`<g data-piece="${esc(target.id)}" transform="${transform}"><text x="0" y="-12" class="label">${esc(target.name||target.id)}</text><path class="boundary" d="${pieceBoundary(target)}"/>${offsetMarkup}${featureSvg(target).join("")}</g>`);
        cursor+=dim.width+gapModel;
      });
      const layoutWidthModel=Math.max(1,cursor-gapModel);
      const maxHeightModel=Math.max(...targets.map(target=>exportBounds(target).height));
      const physicalWidth=scale?Math.ceil(layoutWidthModel*scale):Math.ceil(layoutWidthModel);
      const physicalHeight=scale?Math.ceil((maxHeightModel+80)*scale):Math.ceil(maxHeightModel+80);
      return`<svg xmlns="${ns}" width="${physicalWidth}${scale?"mm":""}" height="${physicalHeight}${scale?"mm":""}" viewBox="0 0 ${layoutWidthModel} ${maxHeightModel+80}" role="img" aria-label="All selected pattern pieces" data-patnex-scale="${scale||0}"><defs><style>.boundary{fill:#fffefa;stroke:#242321;stroke-width:2}.label{font-family:Arial,sans-serif;font-size:12px;fill:#77736c}.piece-label,.annotation-name{font-family:Arial,sans-serif;font-weight:bold;fill:#242321}.annotation-note{font-family:Arial,sans-serif;font-size:10px;fill:#77736c}</style></defs>${groups.join("")}</svg>`;
    };

    const paperSizes={
      a4:{name:"A4",width:210,height:297,printWidth:190,printHeight:277},
      letter:{name:"US Letter",width:215.9,height:279.4,printWidth:195.9,printHeight:259.4},
      a3:{name:"A3",width:297,height:420,printWidth:277,printHeight:400}
    };
    const download=(name,content,type)=>{
      const blob=new Blob([content],{type});
      const url=URL.createObjectURL(blob);
      const link=document.createElement("a");link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    };

    const selectedPieces=()=>{
      const range=root.querySelector("[data-export-piece-range]")?.value||settings.pieceRange;
      if(range==="selected"){
        const id=root.querySelector("[data-export-selected-piece]")?.value||settings.selectedPiece;
        return pieces.filter(piece=>piece.id===id);
      }
      return pieces;
    };
    const selectedSize=()=>root.querySelector("[data-export-size]")?.value||settings.size||grading.activeSize||grading.baseSize;
    const getWarnings=()=>{
      const warnings=[];
      if(!calibration)warnings.push("Calibration is missing. True-scale and seam allowance output are disabled.");
      if(settings.scale===100&&!calibration)warnings.push("100% output cannot be verified without calibration.");
      if(selectedPieces().some(piece=>piece.vertices?.length<3))warnings.push("One or more selected pieces have incomplete boundaries.");
      if(selectedPieces().some(piece=>piece.closed===false))warnings.push("One or more selected pieces have open boundaries.");
      if(settings.seam&&selectedPieces().some(piece=>{const config=seams.configs?.[piece.id];return config?.enabled&&!calibration;}))warnings.push("Seam allowance requires project calibration.");
      return warnings;
    };

    const updatePreview=()=>{
      const size=selectedSize();
      const derivedPieces=selectedPieces().map(piece=>derived(piece,size));
      settings.format=root.querySelector("[data-export-format]")?.value||settings.format;
      settings.pieceRange=root.querySelector("[data-export-piece-range]")?.value||settings.pieceRange;
      settings.selectedPiece=root.querySelector("[data-export-selected-piece]")?.value||settings.selectedPiece;
      settings.size=size;
      settings.paper=root.querySelector("[data-export-paper]")?.value||settings.paper;
      settings.overlap=Math.max(0,Number(root.querySelector("[data-export-overlap]")?.value||settings.overlap));
      settings.tiled=root.querySelector("[data-export-tiled]")?.checked??settings.tiled;
      settings.seam=root.querySelector("[data-export-seam]")?.checked??settings.seam;
      settings.features=root.querySelector("[data-export-features]")?.checked??settings.features;
      settings.labels=root.querySelector("[data-export-labels]")?.checked??settings.labels;
      settings.measurements=root.querySelector("[data-export-measurements]")?.checked??settings.measurements;
      settings.annotations=root.querySelector("[data-export-annotations]")?.checked??settings.annotations;
      settings.scale=Number(root.querySelector("[data-export-scale]")?.value||settings.scale);
      persist();

      const preview=root.querySelector("[data-export-preview]");
      if(!derivedPieces.length){preview.innerHTML='<div class="note">No pattern pieces are available.</div>';return;}
      if(!settings.tiled||settings.scale!==100){
        preview.innerHTML=buildStandaloneSvg(derivedPieces[0]);
      }else{
        const paper=paperSizes[settings.paper];
        let pageCount=0;
        const previewTiles=[];
        let tileNumber=0;
        derivedPieces.forEach(piece=>{
          const dim=exportBounds(piece);
          if(!calibration){pageCount+=1;return;}
          const widthMm=dim.width*calibration.scaleMmPerModelUnit;
          const heightMm=dim.height*calibration.scaleMmPerModelUnit;
          const stepWidth=Math.max(1,paper.printWidth-settings.overlap);
          const stepHeight=Math.max(1,paper.printHeight-settings.overlap);
          const cols=widthMm<=paper.printWidth?1:Math.max(1,Math.ceil((widthMm-settings.overlap)/stepWidth));
          const rows=heightMm<=paper.printHeight?1:Math.max(1,Math.ceil((heightMm-settings.overlap)/stepHeight));
          pageCount+=cols*rows;
          for(let row=0;row<rows&&previewTiles.length<12;row++){
            for(let col=0;col<cols&&previewTiles.length<12;col++){
              tileNumber++;
              const originX=dim.minX+col*stepWidth/calibration.scaleMmPerModelUnit;
              const originY=dim.minY+row*stepHeight/calibration.scaleMmPerModelUnit;
              const viewWidth=paper.printWidth/calibration.scaleMmPerModelUnit;
              const viewHeight=paper.printHeight/calibration.scaleMmPerModelUnit;
              previewTiles.push(`<div class="tile-preview-page"><svg viewBox="${originX} ${originY} ${viewWidth} ${viewHeight}" role="img" aria-label="Clipped tile ${tileNumber}"><path d="${pieceBoundary(piece)}" fill="#fffefa" stroke="#242321" stroke-width="2"/><text x="${originX+4}" y="${originY+18}" class="label">${esc(piece.name||piece.id)}</text></svg><span class="tile-id">${tileNumber}</span><div class="tiny muted">row ${row+1}/${rows}, column ${col+1}/${cols}</div></div>`);
            }
          }
        });
        preview.innerHTML=`<div class="tile-preview-grid">${previewTiles.join("")}${pageCount>12?'<div class="tiny muted">Additional tiles omitted from preview.</div>':""}</div>`;
        root.querySelector("[data-export-page-count]").textContent=`${pageCount} page${pageCount===1?"":"s"}`;
      }

      const combined=getDimensions({vertices:derivedPieces.flatMap(piece=>piece.vertices)});
      const widthMm=calibration?combined.width*calibration.scaleMmPerModelUnit:null;
      const heightMm=calibration?combined.height*calibration.scaleMmPerModelUnit:null;
      root.querySelector("[data-export-preview-size]").textContent=calibration?`Overall bounds: ${(widthMm/10).toFixed(1)} cm × ${(heightMm/10).toFixed(1)} cm (${widthMm.toFixed(0)} × ${heightMm.toFixed(0)} mm)`:"Overall bounds require calibration";
      root.querySelector("[data-export-preview-scale]").textContent=`Scale ${settings.scale}% · ${paperSizes[settings.paper].name}`;
      root.querySelector("[data-export-calibration-badge]").textContent=calibration?"Calibration valid":"Calibration missing";
      root.querySelector("[data-export-calibration-badge]").className=`badge ${calibration?"good":"warn"}`;

      const warnings=getWarnings();
      root.querySelector("[data-export-warnings]").innerHTML=warnings.length?warnings.map(warning=>`<div class="export-warning">• ${escapeXml(warning)}</div>`).join(""):'<span class="export-error">•</span> No blocking export warnings detected.';
      const format=settings.format==="svg"?"SVG":settings.format==="pdf"?"PDF / browser print":"JSON project";
      root.querySelector("[data-export-run]").textContent=`Export ${format}`;
    };

    const populate=()=>{
      const sizeSelect=root.querySelector("[data-export-size]");
      sizeSelect.innerHTML=sizeLabels.map(label=>`<option value="${esc(label)}">${esc(label)}${label===grading.baseSize?" · base":""}</option>`).join("");
      const pieceSelect=root.querySelector("[data-export-selected-piece]");
      pieceSelect.innerHTML=pieces.map(piece=>`<option value="${esc(piece.id)}">${esc(piece.name||piece.id)}</option>`).join("");
      root.querySelector("[data-export-format]").value=settings.format;
      root.querySelector("[data-export-piece-range]").value=settings.pieceRange;
      root.querySelector("[data-export-selected-piece]").value=pieces.some(piece=>piece.id===settings.selectedPiece)?settings.selectedPiece:(pieces[0]?.id||"");
      sizeSelect.value=sizeLabels.includes(settings.size)?settings.size:(grading.activeSize||grading.baseSize);
      root.querySelector("[data-export-paper]").value=settings.paper;
      root.querySelector("[data-export-overlap]").value=settings.overlap;
      root.querySelector("[data-export-scale]").value=settings.scale;
      root.querySelector("[data-export-tiled]").checked=settings.tiled;
      root.querySelector("[data-export-seam]").checked=settings.seam;
      root.querySelector("[data-export-features]").checked=settings.features;
      root.querySelector("[data-export-labels]").checked=settings.labels;
      root.querySelector("[data-export-measurements]").checked=settings.measurements;
      root.querySelector("[data-export-annotations]").checked=settings.annotations;
      const label=root.querySelector("[data-export-project-label]");
      if(label)label.textContent=(active?.name||"PATNEX PROJECT").toUpperCase();
      updatePreview();
    };

    const printCalibration=()=>{
      const printWindow=window.open("","_blank");
      if(!printWindow){alert("Allow pop-ups to open the print calibration page.");return;}
      const calibrated=!!calibration;
      printWindow.document.write(`<!doctype html><html><head><title>PATNEX 100 mm calibration square</title><style>@page{size:auto;margin:8mm}html,body{margin:0}body{font-family:Arial,sans-serif}.wrap{width:184mm;margin:8mm auto;text-align:center}.square{width:100mm;height:100mm;border:2px solid #000;box-sizing:border-box;margin:20mm auto 10mm}.warn{color:#b34a32;font-weight:bold}@media print{button{display:none}}</style></head><body><div class="wrap"><h1>100 mm calibration test</h1>${calibrated?"":"<p class='warn'>NO CALIBRATION FOUND — physical scale is not verified.</p>"}<div class="square"></div><p>Measure the square with a physical ruler. It must be exactly 100 mm × 100 mm.</p><p>Disable browser “Fit to page”, “Shrink to fit”, and scale any print setting to 100%.</p><button onclick="window.print()">Print test square</button></div></body></html>`);
      printWindow.document.close();
    };

    const printPdf=()=>{
      if(settings.scale!==100){alert("Browser printing is available only at 100% / Actual Size.");return;}
      if(!calibration){alert("Printing at 100% requires project calibration.");return;}
      const size=selectedSize(),targets=selectedPieces().map(piece=>derived(piece,size));
      const paper=paperSizes[settings.paper];
      const win=window.open("","_blank");
      if(!win){alert("Allow pop-ups to open the browser print layout.");return;}
      const mmPerUnit=calibration.scaleMmPerModelUnit;
      const overlapMm=Math.max(0,settings.overlap);
      const pages=[];
      targets.forEach((target,pieceIndex)=>{
        const dim=exportBounds(target);
        const widthMm=dim.width*mmPerUnit,heightMm=dim.height*mmPerUnit;
        if(!settings.tiled){
          if(widthMm>paper.printWidth||heightMm>paper.printHeight){
            alert(`"${target.name||target.id}" is ${widthMm.toFixed(1)} × ${heightMm.toFixed(1)} mm and will not fit a ${paper.name} printable area. Enable tiling or choose a larger paper.`);
            return;
          }
          const tileIndex=pages.length+1;
          const offset=seamOffset(target);
          const offsetMarkup=offset.length?`<polygon class="seam-allowance" points="${offset.map(point=>`${point.x},${point.y}`).join(" ")}" fill="none" stroke="#bd583d" stroke-width="1.5" stroke-dasharray="5 4"/>`:"";
          pages.push(`<section class="page"><div class="page-label">${esc(target.name||target.id)} · 1/1 · ${esc(size)} · 100% / Actual Size</div><svg xmlns="${ns}" width="${widthMm}mm" height="${heightMm}mm" viewBox="${dim.minX} ${dim.minY} ${dim.width} ${dim.height}" role="img" aria-label="${esc(target.name||target.id)}"><defs><style>.boundary{fill:#fffefa;stroke:#242321;stroke-width:${2/mmPerUnit}}.piece-label,.annotation-name{font-family:Arial,sans-serif;font-weight:bold;fill:#242321}.annotation-note,.label{font-family:Arial,sans-serif;font-size:${10/mmPerUnit}px;fill:#77736c}</style></defs><g><path class="boundary" d="${pieceBoundary(target)}"/>${offsetMarkup}${featureSvg(target).join("")}</g></svg><div class="assembly">Printer scaling must be 100% / Actual Size. Measure the 100 mm calibration square before cutting fabric.</div></section>`);
          return;
        }
        const stepWidth=Math.max(1,paper.printWidth-overlapMm);
        const stepHeight=Math.max(1,paper.printHeight-overlapMm);
        const cols=widthMm<=paper.printWidth?1:Math.max(1,Math.ceil((widthMm-overlapMm)/stepWidth));
        const rows=heightMm<=paper.printHeight?1:Math.max(1,Math.ceil((heightMm-overlapMm)/stepHeight));
        for(let row=0;row<rows;row++){
          for(let col=0;col<cols;col++){
            const tileIndex=pages.length+1;
            const originModelX=dim.minX+(col*stepWidth/mmPerUnit);
            const originModelY=dim.minY+(row*stepHeight/mmPerUnit);
            const viewWidth=Math.min(paper.printWidth/mmPerUnit,dim.width-originModelX+dim.minX);
            const viewHeight=Math.min(paper.printHeight/mmPerUnit,dim.height-originModelY+dim.minY);
            const offset=seamOffset(target);
            const offsetMarkup=offset.length?`<polygon class="seam-allowance" points="${offset.map(point=>`${point.x},${point.y}`).join(" ")}" fill="none" stroke="#bd583d" stroke-width="1.5" stroke-dasharray="5 4"/>`:"";
            pages.push(`<section class="page"><div class="page-label">Tile ${tileIndex} · ${esc(target.name||target.id)} · row ${row+1}/${rows}, column ${col+1}/${cols} · ${esc(size)}</div><svg xmlns="${ns}" width="${paper.printWidth}mm" height="${paper.printHeight}mm" viewBox="${originModelX} ${originModelY} ${paper.printWidth/mmPerUnit} ${paper.printHeight/mmPerUnit}" role="img" aria-label="Tile ${tileIndex}"><defs><style>.boundary{fill:#fffefa;stroke:#242321;stroke-width:${2/mmPerUnit}}.piece-label,.annotation-name{font-family:Arial,sans-serif;font-weight:bold;fill:#242321}.annotation-note,.label{font-family:Arial,sans-serif;font-size:${10/mmPerUnit}px;fill:#77736c}.alignment{fill:none;stroke:#77736c;stroke-width:${1/mmPerUnit};stroke-dasharray:${4/mmPerUnit} ${4/mmPerUnit}}</style></defs><g><path class="boundary" d="${pieceBoundary(target)}"/>${offsetMarkup}${featureSvg(target).join("")}</g><g class="alignment"><path d="M ${originModelX} ${originModelY+10/mmPerUnit} L ${originModelX+20/mmPerUnit} ${originModelY+10/mmPerUnit} M ${originModelX+10/mmPerUnit} ${originModelY} L ${originModelX+10/mmPerUnit} ${originModelY+20/mmPerUnit}"/><path d="M ${originModelX+paper.printWidth/mmPerUnit-20/mmPerUnit} ${originModelY+paper.printHeight/mmPerUnit-10/mmPerUnit} L ${originModelX+paper.printWidth/mmPerUnit} ${originModelY+paper.printHeight/mmPerUnit-10/mmPerUnit} M ${originModelX+paper.printWidth/mmPerUnit-10/mmPerUnit} ${originModelY+paper.printHeight/mmPerUnit-20/mmPerUnit} L ${originModelX+paper.printWidth/mmPerUnit-10/mmPerUnit} ${originModelY+paper.printHeight/mmPerUnit}"/></g></svg><div class="assembly">Assembly: align matching tile edges and overlap marks. Printer scaling must be 100% / Actual Size. Do not select Fit to page.</div></section>`);
          }
        }
      });
      if(!pages.length){
        win.close();
        return;
      }
      const pageCss=`@page{size:${paper.name==="US Letter"?"letter":paper.name.toLowerCase()};margin:0}@media print{html,body{width:${paper.width}mm;height:auto;margin:0!important;padding:0!important}.page{width:${paper.width}mm;height:${paper.height}mm;break-after:page;position:relative;margin:0;padding:10mm;box-sizing:border-box}.page:last-child{break-after:auto}.page svg{display:block;width:${paper.printWidth}mm;height:${paper.printHeight}mm;margin:0;padding:0;transform:none}.page-label{position:absolute;top:2mm;left:10mm;font-size:9px}.assembly{position:absolute;bottom:2mm;left:10mm;font-size:8px}}@media screen{body{margin:0 auto;font-family:Arial,sans-serif}.page{width:${paper.width}mm;min-height:${paper.height}mm;border:1px solid #ccc;margin:5mm auto;position:relative;box-sizing:border-box;padding:10mm}.page svg{display:block;width:${paper.printWidth}mm;height:${paper.printHeight}mm}.page-label{position:absolute;top:2mm;left:10mm;font-size:9px}.assembly{position:absolute;bottom:2mm;left:10mm;font-size:8px}}`;
      win.document.write(`<!doctype html><html><head><title>PATNEX true-scale print layout</title><style>${pageCss}</style></head><body>${pages.join("")}<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),250))</script></body></html>`);
      win.document.close();
    };

    root.addEventListener("change",event=>{
      if(event.target.matches("[data-export-format],[data-export-piece-range],[data-export-selected-piece],[data-export-size],[data-export-scale],[data-export-paper],[data-export-overlap],[data-export-tiled],[data-export-seam],[data-export-features],[data-export-labels],[data-export-measurements],[data-export-annotations]"))updatePreview();
    });
    root.addEventListener("click",event=>{
      if(event.target.closest("[data-export-run]")){
        const format=root.querySelector("[data-export-format]").value;
        if(format==="svg"){
          const size=selectedSize(),targets=selectedPieces().map(piece=>derived(piece,size));
          if(!targets.length)return;
          if(targets.length===1)download(`${(active?.name||"PATNEX").replace(/[^a-z0-9_-]+/gi,"_")}-${size}-${targets[0].id}.svg`,buildStandaloneSvg(targets[0]),"image/svg+xml");
          else download(`${(active?.name||"PATNEX").replace(/[^a-z0-9_-]+/gi,"_")}-${size}-pieces.svg`,buildAllPiecesSvg(targets),"image/svg+xml");
        }else if(format==="pdf")printPdf();
        else if(window.PATNEX_PROJECTS&&active){
          const payload=window.PATNEX_PROJECTS.exportProject(active.id);
          if(payload)download(`${(active.name||"PATNEX").replace(/[^a-z0-9_-]+/gi,"_")}.patnex.json`,JSON.stringify(payload,null,2),"application/json");
        }
      }
      if(event.target.closest("[data-print-calibration]"))printCalibration();
      if(event.target.closest("[data-export-json]")&&window.PATNEX_PROJECTS&&active){
        const payload=window.PATNEX_PROJECTS.exportProject(active.id);
        if(payload)download(`${(active.name||"PATNEX").replace(/[^a-z0-9_-]+/gi,"_")}.patnex.json`,JSON.stringify(payload,null,2),"application/json");
      }
    });
    populate();
  });
})();
