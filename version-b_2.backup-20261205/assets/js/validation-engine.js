(() => {
  const geometryKey="patnex-version-b-geometry-v1";
  const measurementKey="patnex-version-b-measurements-v1";
  const seamKey="patnex-version-b-seam-allowances-v1";
  const gradingKey="patnex-version-b-grading-v1";
  const advancedKey="patnex-version-b-advanced-workflow-v1";
  const featureKey="patnex-version-b-pattern-features-v1";
  const reportKey="patnex-version-b-validation-v1";
  const ns="http://www.w3.org/2000/svg";

  document.addEventListener("DOMContentLoaded",()=>{
    const root=document.querySelector("[data-screen='pattern-editor']");
    if(!root)return;
    const canvas=root.querySelector("[data-editor-canvas]");
    const svg=canvas?.querySelector("svg");
    if(!canvas||!svg)return;

    let model=null;
    let measurementState=null;
    let seamState=null;
    let gradingState=null;
    let advancedState=null;
    let featureState=null;
    let activePieceId="FS-FR-01";
    let activeSize="M";
    let report=null;
    let severityFilter="all";
    let categoryFilter="all";

    const clone=value=>JSON.parse(JSON.stringify(value));
    const setStatus=message=>{
      const status=root.querySelector("[data-tool-status]");
      if(status)status.textContent=message;
    };
    const getPiece=()=>model?.pieces.find(piece=>piece.id===activePieceId)||model?.pieces[0];

    let resultSequence=1;
    const addResult=(results,{severity,category,message,description="",action="",pieceId=null,edgeId=null,vertexId=null,sizeId=null,ruleId=null,status="current"})=>{
      results.push({
        id:`VR-${Date.now().toString(36)}-${resultSequence++}`,
        ruleId,
        severity,
        category,
        message,
        description,
        action,
        pieceId,
        edgeId,
        vertexId,
        sizeId,
        sourceEngine:"Pattern Validation",
        timestamp:new Date().toISOString(),
        status
      });
    };

    const ccw=(a,b,c)=>((c.y-a.y)*(b.x-a.x)-(b.y-a.y)*(c.x-a.x))>=0;
    const segmentsIntersect=(a,b,c,d)=>{
      return ccw(a,c,d)!==ccw(b,c,d)&&ccw(a,b,c)!==ccw(a,b,d);
    };
    const validateGeometryPiece=(results,target)=>{
      if(!target){
        addResult(results,{severity:"error",category:"Project Integrity",message:"No pattern piece is available.",action:"Create or select a pattern piece.",ruleId:"PROJECT-EMPTY"});
        return;
      }
      if(!Array.isArray(target.vertices)||target.vertices.length===0){
        addResult(results,{severity:"error",category:"Geometry",message:`${target.name||target.id} has no vertices.`,action:"Add vertices to the pattern boundary.",pieceId:target.id,ruleId:"GEO-NO-VERTICES"});
        return;
      }
      if(target.vertices.length<3){
        addResult(results,{severity:"warning",category:"Boundary",message:`${target.name||target.id} has fewer than 3 vertices.`,action:"Add or close boundary vertices.",pieceId:target.id,ruleId:"GEO-LOW-VERTEX-COUNT"});
      }
      if(!target.closed){
        addResult(results,{severity:"info",category:"Boundary",message:`${target.name||target.id} is an open boundary.`,action:"Close the boundary if a closed pattern piece is required.",pieceId:target.id,ruleId:"GEO-OPEN-BOUNDARY"});
      }
      const ids=new Set(),duplicateIds=new Set();
      target.vertices.forEach(vertex=>{
        if(ids.has(vertex.id))duplicateIds.add(vertex.id);
        ids.add(vertex.id);
        if(!Number.isFinite(vertex.x)||!Number.isFinite(vertex.y)){
          addResult(results,{severity:"error",category:"Vertex",message:`Vertex ${vertex.id} has invalid coordinates.`,action:"Move or replace the vertex.",pieceId:target.id,vertexId:vertex.id,ruleId:"GEO-INVALID-VERTEX"});
        }
      });
      duplicateIds.forEach(id=>addResult(results,{severity:"error",category:"Vertex",message:`Duplicate vertex ID ${id}.`,action:"Remove duplicate geometry or regenerate IDs.",pieceId:target.id,vertexId:id,ruleId:"GEO-DUPLICATE-VERTEX"}));

      const coordinateGroups=new Map();
      target.vertices.forEach(vertex=>{
        if(!Number.isFinite(vertex.x)||!Number.isFinite(vertex.y))return;
        const key=`${vertex.x.toFixed(3)},${vertex.y.toFixed(3)}`;
        if(!coordinateGroups.has(key))coordinateGroups.set(key,[]);
        coordinateGroups.get(key).push(vertex);
      });
      coordinateGroups.forEach(vertices=>{
        if(vertices.length>1){
          vertices.slice(1).forEach(vertex=>{
            if(!Number.isFinite(vertex.x)||!Number.isFinite(vertex.y))return;
            addResult(results,{severity:"warning",category:"Vertex",message:`Vertices coincide at ${vertex.x.toFixed(1)}, ${vertex.y.toFixed(1)}.`,action:"Review and merge vertices if intentional.",pieceId:target.id,vertexId:vertex.id,ruleId:"GEO-COINCIDENT-VERTICES"});
          });
        }
      });

      const edgeKeys=new Set();
      (target.edges||[]).forEach(edge=>{
        if(!ids.has(edge.from)||!ids.has(edge.to)){
          addResult(results,{severity:"error",category:"Edge",message:`Edge ${edge.id} references a missing vertex.`,action:"Reconnect or delete the invalid edge.",pieceId:target.id,edgeId:edge.id,ruleId:"GEO-MISSING-EDGE-VERTEX"});
          return;
        }
        if(edge.from===edge.to){
          addResult(results,{severity:"error",category:"Edge",message:`Edge ${edge.id} is self-connected.`,action:"Connect it to two distinct vertices.",pieceId:target.id,edgeId:edge.id,ruleId:"GEO-SELF-EDGE"});
          return;
        }
        const from=target.vertices.find(vertex=>vertex.id===edge.from);
        const to=target.vertices.find(vertex=>vertex.id===edge.to);
        if(from&&to&&Math.hypot(to.x-from.x,to.y-from.y)<0.001){
          addResult(results,{severity:"error",category:"Edge",message:`Edge ${edge.id} is degenerate.`,action:"Move or remove the short edge.",pieceId:target.id,edgeId:edge.id,ruleId:"GEO-DEGENERATE-EDGE"});
        }
        const key=[edge.from,edge.to].sort().join(":");
        if(edgeKeys.has(key)){
          addResult(results,{severity:"warning",category:"Edge",message:`Duplicate connection found for edge ${edge.id}.`,action:"Remove the duplicate edge if it is unintended.",pieceId:target.id,edgeId:edge.id,ruleId:"GEO-DUPLICATE-EDGE"});
        }
        edgeKeys.add(key);
      });

      const boundary=target.vertices.filter(vertex=>vertex.kind==="boundary");
      if(target.closed&&boundary.length>=3){
        const points=boundary.map(vertex=>({x:vertex.x,y:vertex.y}));
        for(let i=0;i<points.length;i++){
          for(let j=i+1;j<points.length;j++){
            if(j===i+1||(i===0&&j===points.length-1))continue;
            if(segmentsIntersect(points[i],points[(i+1)%points.length],points[j],points[(j+1)%points.length])){
              addResult(results,{severity:"warning",category:"Geometry",message:`Potential self-intersection in ${target.name||target.id}.`,action:"Review the affected boundary segments.",pieceId:target.id,ruleId:"GEO-SELF-INTERSECTION"});
              i=points.length;break;
            }
          }
        }
      }

      (target.curves||[]).forEach(curve=>{
        if(!curve.startVertexId||!curve.controlVertexId||!curve.endVertexId){
          addResult(results,{severity:"error",category:"Curve",message:`Curve ${curve.id} is missing a vertex reference.`,action:"Restore start, control, and end vertex IDs.",pieceId:target.id,ruleId:"CURVE-MISSING-REFERENCE"});
          return;
        }
        const start=target.vertices.find(vertex=>vertex.id===curve.startVertexId);
        const control=target.vertices.find(vertex=>vertex.id===curve.controlVertexId);
        const end=target.vertices.find(vertex=>vertex.id===curve.endVertexId);
        if(!start||!control||!end){
          addResult(results,{severity:"error",category:"Curve",message:`Curve ${curve.id} references missing vertices.`,action:"Reconnect or delete the invalid curve.",pieceId:target.id,ruleId:"CURVE-MISSING-VERTEX"});
          return;
        }
        if(!Number.isFinite(control.x)||!Number.isFinite(control.y)||Math.hypot(end.x-start.x,end.y-start.y)<0.001){
          addResult(results,{severity:"warning",category:"Curve",message:`Curve ${curve.id} may be degenerate.`,action:"Move or replace the control/end points.",pieceId:target.id,ruleId:"CURVE-DEGENERATE"});
        }
      });
    };

    const validateMeasurement=(results,target)=>{
      const cal=measurementState?.calibration;
      if(!cal){
        addResult(results,{severity:"info",category:"Measurement",message:"Physical measurements are not calibrated.",action:"Create a project calibration reference.",pieceId:target?.id,ruleId:"MEASURE-NO-CALIBRATION"});
      }else{
        if(!Number.isFinite(cal.scaleMmPerModelUnit)||cal.scaleMmPerModelUnit<=0||cal.referenceDistanceModel<=0){
          addResult(results,{severity:"error",category:"Measurement",message:"Calibration data is invalid.",action:"Remove and recreate project calibration.",pieceId:target?.id,ruleId:"MEASURE-INVALID-CALIBRATION"});
        }else{
          addResult(results,{severity:"passed",category:"Measurement",message:"Project calibration is valid.",pieceId:target?.id,ruleId:"MEASURE-CALIBRATION-PASS"});
        }
      }
      const definitions=measurementState?.measurements||[];
      definitions.filter(definition=>!definition.pieceId||definition.pieceId===target?.id).forEach(definition=>{
        if(!definition.id||!definition.type){
          addResult(results,{severity:"error",category:"Measurement",message:"A measurement definition is incomplete.",action:"Delete or recreate the measurement.",pieceId:target?.id,ruleId:"MEASURE-INCOMPLETE-DEFINITION"});
          return;
        }
        if(definition.type==="distance"){
          const vertexIds=definition.vertexIds||[];
          if(vertexIds.length!==2||vertexIds.some(id=>!target?.vertices.some(vertex=>vertex.id===id))){
            addResult(results,{severity:"warning",category:"Measurement",message:`Measurement ${definition.name||definition.id} references missing vertices.`,action:"Delete or recreate the measurement.",pieceId:target?.id,ruleId:"MEASURE-MISSING-VERTEX"});
          }else{
            addResult(results,{severity:"passed",category:"Measurement",message:`Measurement ${definition.name||definition.id} has valid references.`,pieceId:target?.id,ruleId:"MEASURE-REFERENCE-PASS"});
          }
        }else if(definition.type==="edge"&&!target?.edges?.some(edge=>edge.id===definition.edgeId)){
          addResult(results,{severity:"warning",category:"Measurement",message:`Measurement ${definition.name||definition.id} references a missing edge.`,action:"Delete or recreate the measurement.",pieceId:target?.id,edgeId:definition.edgeId,ruleId:"MEASURE-MISSING-EDGE"});
        }
      });
      (measurementState?.constraints||[]).filter(constraint=>!constraint.pieceId||constraint.pieceId===target?.id).forEach(constraint=>{
        const refs=(constraint.vertexIds||[]).filter(id=>target?.vertices.some(vertex=>vertex.id===id));
        if(refs.length!==2){
          addResult(results,{severity:"warning",category:"Measurement",message:`Constraint ${constraint.name||constraint.id} references missing vertices.`,action:"Remove or recreate the constraint.",pieceId:target?.id,ruleId:"MEASURE-CONSTRAINT-MISSING"});
        }else{
          const from=target.vertices.find(vertex=>vertex.id===refs[0]);
          const to=target.vertices.find(vertex=>vertex.id===refs[1]);
          if(!from||!to||!Number.isFinite(from.x)||!Number.isFinite(from.y)||!Number.isFinite(to.x)||!Number.isFinite(to.y)){
            addResult(results,{severity:"warning",category:"Measurement",message:`Constraint ${constraint.name||constraint.id} references invalid vertex coordinates.`,action:"Move or repair the constraint vertices.",pieceId:target?.id,ruleId:"MEASURE-CONSTRAINT-INVALID"});
            return;
          }
          const current=Math.hypot(to.x-from.x,to.y-from.y);
          const targetUnit=constraint.targetDistance||0;
          addResult(results,{severity:"info",category:"Measurement",message:`Constraint ${constraint.name||constraint.id}: current ${current.toFixed(1)} model units.`,description:`Configured target ${targetUnit} ${constraint.unit||"mm"}.`,action:"Review target tolerance manually.",pieceId:target?.id,ruleId:"MEASURE-CONSTRAINT-STATUS"});
        }
      });
    };

    const validateSeamAllowance=(results,target)=>{
      const config=seamState?.configs?.[target?.id];
      if(!config){
        addResult(results,{severity:"info",category:"Seam Allowance",message:"No seam allowance configuration exists for this piece.",action:"Configure seam allowance if required.",pieceId:target?.id,ruleId:"SA-NO-CONFIG"});
        return;
      }
      if(config.enabled){
        if(!Number.isFinite(config.defaultAmountMm)||config.defaultAmountMm<0){
          addResult(results,{severity:"error",category:"Seam Allowance",message:"Default seam allowance amount is invalid.",action:"Set a zero or positive millimeter amount.",pieceId:target?.id,ruleId:"SA-INVALID-AMOUNT"});
        }else{
          addResult(results,{severity:"passed",category:"Seam Allowance",message:"Default seam allowance amount is valid.",pieceId:target?.id,ruleId:"SA-AMOUNT-PASS"});
        }
        if(!target.closed){
          addResult(results,{severity:"warning",category:"Seam Allowance",message:"Seam allowance offset is not supported reliably for an open boundary.",action:"Close the pattern boundary or use an open-boundary workflow.",pieceId:target?.id,ruleId:"SA-OPEN-BOUNDARY"});
        }
        Object.entries(config.edgeOverrides||{}).forEach(([edgeId,override])=>{
          if(!target.edges?.some(edge=>edge.id===edgeId)){
            addResult(results,{severity:"warning",category:"Seam Allowance",message:`Seam override references missing edge ${edgeId}.`,action:"Restore the default or remap the edge override.",pieceId:target?.id,edgeId,ruleId:"SA-MISSING-EDGE"});
          }else if(!Number.isFinite(override.amountMm)||override.amountMm<0){
            addResult(results,{severity:"error",category:"Seam Allowance",message:`Seam override for edge ${edgeId} is invalid.`,action:"Set a zero or positive override amount.",pieceId:target?.id,edgeId,ruleId:"SA-INVALID-OVERRIDE"});
          }
        });
      }else{
        addResult(results,{severity:"info",category:"Seam Allowance",message:"Seam allowance is disabled for this piece.",pieceId:target?.id,ruleId:"SA-DISABLED"});
      }
    };

    const validateGrading=(results,target)=>{
      if(!gradingState?.baseSize){
        addResult(results,{severity:"error",category:"Grading",message:"Grading profile has no base size.",action:"Select a base size.",pieceId:target?.id,ruleId:"GRADE-NO-BASE"});
        return;
      }
      if(!Array.isArray(gradingState.sizes)||gradingState.sizes.length<2){
        addResult(results,{severity:"warning",category:"Grading",message:"Grading profile has fewer than 2 sizes.",action:"Add a target size.",pieceId:target?.id,ruleId:"GRADE-FEW-SIZES"});
      }else{
        addResult(results,{severity:"passed",category:"Grading",message:"Grading size set structure is valid.",pieceId:target?.id,ruleId:"GRADE-SIZE-PASS"});
      }
      const labels=gradingState.sizes?.map(size=>size.label)||[];
      if(new Set(labels).size!==labels.length){
        addResult(results,{severity:"error",category:"Grading",message:"Duplicate grading size labels detected.",action:"Rename duplicate sizes.",pieceId:target?.id,ruleId:"GRADE-DUPLICATE-SIZE"});
      }
      const pieceRules=gradingState.rules?.[target?.id]||{};
      Object.entries(pieceRules).forEach(([vertexId,sizeRules])=>{
        if(!target?.vertices.some(vertex=>vertex.id===vertexId)){
          addResult(results,{severity:"warning",category:"Grading",message:`Grading rule references missing vertex ${vertexId}.`,action:"Remove or remap the grading rule.",pieceId:target?.id,vertexId,ruleId:"GRADE-MISSING-VERTEX"});
        }
        Object.entries(sizeRules||{}).forEach(([sizeLabel,rule])=>{
          if(!gradingState.sizes.some(size=>size.label===sizeLabel)){
            addResult(results,{severity:"error",category:"Grading",message:`Grading rule references missing size ${sizeLabel}.`,action:"Remove or remap the rule.",pieceId:target?.id,vertexId,sizeId:sizeLabel,ruleId:"GRADE-MISSING-SIZE"});
          }
          if(!Number.isFinite(rule.dx)||!Number.isFinite(rule.dy)){
            addResult(results,{severity:"error",category:"Grading",message:`Grading rule for ${vertexId} contains invalid DX/DY.`,action:"Enter finite numeric displacement values.",pieceId:target?.id,vertexId,sizeId:sizeLabel,ruleId:"GRADE-INVALID-DXDY"});
          }
        });
      });
    };

    const loadStates=()=>{
      try{model=JSON.parse(localStorage.getItem(geometryKey)||"null");}catch(_){model=null;}
      if(!model?.pieces){
        model={pieces:[
          {id:"FS-FR-01",name:"Front panel",closed:true,vertices:[],edges:[],curves:[]}
        ]};
      }
      try{measurementState=JSON.parse(localStorage.getItem(measurementKey)||"null");}catch(_){measurementState=null;}
      try{seamState=JSON.parse(localStorage.getItem(seamKey)||"null");}catch(_){seamState=null;}
      try{gradingState=JSON.parse(localStorage.getItem(gradingKey)||"null");}catch(_){gradingState=null;}
      try{advancedState=JSON.parse(localStorage.getItem(advancedKey)||"null");}catch(_){advancedState=null;}
      try{featureState=JSON.parse(localStorage.getItem(featureKey)||"null");}catch(_){featureState=null;}
      if(gradingState?.activeSize)activeSize=gradingState.activeSize;
    };
    loadStates();

    const runValidation=(scope="project")=>{
      loadStates();
      const results=[];
      if(!model.pieces||model.pieces.length===0){
        addResult(results,{severity:"error",category:"Project Integrity",message:"Project has no pattern pieces.",action:"Create or restore a pattern piece.",ruleId:"PROJECT-NO-PIECES"});
      }else{
        addResult(results,{severity:"passed",category:"Project Integrity",message:`Project contains ${model.pieces.length} pattern pieces.`,ruleId:"PROJECT-PIECES-PASS"});
      }
      const duplicatePieceIds=new Set();
      const pieceIds=new Set();
      model.pieces.forEach(piece=>{
        if(pieceIds.has(piece.id))duplicatePieceIds.add(piece.id);
        pieceIds.add(piece.id);
      });
      duplicatePieceIds.forEach(id=>addResult(results,{severity:"error",category:"Project Integrity",message:`Duplicate piece ID ${id}.`,action:"Renaming or duplication needs a unique piece ID.",pieceId:id,ruleId:"PROJECT-DUPLICATE-PIECE"}));

      const targets=scope==="piece"?[getPiece()].filter(Boolean):model.pieces;
      targets.forEach(target=>{
        validateGeometryPiece(results,target);
        validateMeasurement(results,target);
        validateSeamAllowance(results,target);
        validateGrading(results,target);
      });
      (advancedState?.relationships||[]).forEach(rel=>{
        const pieceA=model.pieces.find(piece=>piece.id===rel.pieceA);
        const pieceB=model.pieces.find(piece=>piece.id===rel.pieceB);
        const edgeA=pieceA?.edges.find(edge=>edge.id===rel.edgeA);
        const edgeB=pieceB?.edges.find(edge=>edge.id===rel.edgeB);
        if(!pieceA||!pieceB||!edgeA||!edgeB){
          addResult(results,{severity:"error",category:"Project Integrity",message:`Seam relationship ${rel.id} has a broken piece or edge reference.`,action:"Remove or recreate the seam relationship.",pieceId:!pieceA?rel.pieceA:(!pieceB?rel.pieceB:null),edgeId:!edgeA?rel.edgeA:(!edgeB?rel.edgeB:null),ruleId:"ADV-BROKEN-SEAM"});
        }else{
          addResult(results,{severity:rel.broken||rel.compatibility==="Mismatch"?"warning":"passed",category:"Seam",message:`Seam relationship ${rel.id}: ${rel.compatibility||"Unclassified"} (${Number(rel.percentage||0).toFixed(1)}% difference).`,description:`${rel.lengthA?.toFixed(1)||"?"} versus ${rel.lengthB?.toFixed(1)||"?"} model units.`,action:rel.compatibility==="Mismatch"?"Review edge selection and intended sew alignment.":"No automatic geometry change is applied.",pieceId:pieceA.id,edgeId:edgeA.id,ruleId:"ADV-SEAM-COMPATIBILITY"});
        }
      });
      (advancedState?.groups||[]).forEach(group=>{
        if(!group.name?.trim()){
          addResult(results,{severity:"warning",category:"Project Integrity",message:`Group ${group.id} has no name.`,action:"Assign a group name.",ruleId:"ADV-GROUP-NAME"});
        }
        (group.pieceIds||[]).forEach(pieceId=>{
          if(!model.pieces.some(piece=>piece.id===pieceId)){
            addResult(results,{severity:"error",category:"Project Integrity",message:`Group ${group.name||group.id} references missing piece ${pieceId}.`,action:"Remove the missing piece ID from the group.",pieceId,ruleId:"ADV-GROUP-MISSING-PIECE"});
          }
        });
      });
      model.pieces.forEach(piece=>{
        if(piece.metadata?.mirrored&&(!piece.metadata.sourcePieceId||!model.pieces.some(source=>source.id===piece.metadata.sourcePieceId))){
          addResult(results,{severity:"warning",category:"Project Integrity",message:`Mirrored piece ${piece.name||piece.id} has no intact source reference.`,action:"Keep the source piece or remove the mirrored piece.",pieceId:piece.id,ruleId:"ADV-MIRROR-SOURCE"});
        }
        if(piece.metadata?.splitPiece&&!piece.metadata.sourcePieceId){
          addResult(results,{severity:"warning",category:"Project Integrity",message:`Split piece ${piece.name||piece.id} lacks split provenance.`,action:"Review split-piece references.",pieceId:piece.id,ruleId:"ADV-SPLIT-PROVENANCE"});
        }
        if(featureState?.pieces?.[piece.id]){
          addResult(results,{severity:"passed",category:"Pattern Features",message:`Pattern features are present for ${piece.name||piece.id}.`,pieceId:piece.id,ruleId:"ADV-FEATURE-REFERENCE-PASS"});
        }
      });
      if(scope==="active-size"){
        if(!gradingState?.sizes?.some(size=>size.label===activeSize)){
          addResult(results,{severity:"error",category:"Grading",message:`Active size ${activeSize} is not in the size set.`,action:"Select a valid active size.",sizeId:activeSize,ruleId:"GRADE-INVALID-ACTIVE-SIZE"});
        }else{
          addResult(results,{severity:"passed",category:"Grading",message:`Active size ${activeSize} is a valid size-set entry.`,sizeId:activeSize,ruleId:"GRADE-ACTIVE-SIZE-PASS"});
        }
      }

      if(results.length===0){
        addResult(results,{severity:"info",category:"Project Integrity",message:"No validation rules produced a result.",action:"Refresh validation.",ruleId:"VALIDATION-NO-RULES"});
      }
      report={
        id:`VAL-${Date.now().toString(36)}`,
        scope,
        generatedAt:new Date().toISOString(),
        stale:false,
        results
      };
      try{localStorage.setItem(reportKey,JSON.stringify(report));}catch(_){}
      return report;
    };

    const injectValidationUI=()=>{
      const inspector=root.querySelector(".properties");
      if(!inspector)return;
      inspector.insertAdjacentHTML("beforeend",`
        <div class="prop-group validation-panel">
          <div class="between"><h3>Pattern validation</h3><span class="badge" data-validation-status>Not run</span></div>
          <div class="row" style="margin-top:8px">
            <button type="button" class="btn sm" data-validation-run="project">Validate project</button>
            <button type="button" class="btn sm" data-validation-run="piece">Validate piece</button>
            <button type="button" class="btn sm" data-validation-run="active-size">Active size</button>
          </div>
          <div class="three validation-summary" style="margin-top:9px">
            <span class="badge" data-validation-errors>0 errors</span>
            <span class="badge" data-validation-warnings>0 warnings</span>
            <span class="badge" data-validation-passed>0 passed</span>
          </div>
          <div class="two" style="margin-top:8px">
            <select class="control" data-validation-severity><option value="all">All severities</option><option value="error">Errors</option><option value="warning">Warnings</option><option value="info">Info</option><option value="passed">Passed</option></select>
            <select class="control" data-validation-category><option value="all">All categories</option><option>Geometry</option><option>Boundary</option><option>Vertex</option><option>Edge</option><option>Curve</option><option>Measurement</option><option>Seam Allowance</option><option>Seam</option><option>Grading</option><option>Pattern Features</option><option>Project Integrity</option></select>
          </div>
          <div class="validation-results" data-validation-results><div class="tiny muted">Run validation to generate a report.</div></div>
        </div>
      `);
    };

    injectValidationUI();

    const renderReport=()=>{
      if(!report)return;
      const filtered=report.results.filter(result=>{
        const severityMatch=severityFilter==="all"||result.severity===severityFilter;
        const categoryMatch=categoryFilter==="all"||result.category===categoryFilter;
        return severityMatch&&categoryMatch;
      });
      const counts={
        error:report.results.filter(result=>result.severity==="error").length,
        warning:report.results.filter(result=>result.severity==="warning").length,
        passed:report.results.filter(result=>result.severity==="passed").length
      };
      root.querySelector("[data-validation-errors]").textContent=`${counts.error} errors`;
      root.querySelector("[data-validation-warnings]").textContent=`${counts.warning} warnings`;
      root.querySelector("[data-validation-passed]").textContent=`${counts.passed} passed`;
      root.querySelector("[data-validation-status]").textContent=report.stale?"Outdated":"Current";
      root.querySelector("[data-validation-status]").className=`badge ${counts.error?"warn":counts.warning?"coral":"good"}`;
      const container=root.querySelector("[data-validation-results]");
      container.innerHTML=filtered.length?filtered.map(result=>{
        const severityClass=result.severity==="error"?"warn":result.severity==="warning"?"coral":result.severity==="passed"?"good":"";
        return `<button type="button" class="validation-result" data-validation-result="${result.id}">
          <span class="badge ${severityClass}">${result.severity}</span>
          <span><b class="small">${result.message}</b>${result.description?`<small>${result.description}</small>`:""}${result.action?`<small class="muted">${result.action}</small>`:""}</span>
        </button>`;
      }).join(""):"<div class='tiny muted'>No validation results match the filters.</div>";
    };

    const markStale=()=>{
      if(report){
        report.stale=true;
        root.querySelector("[data-validation-status]").textContent="Outdated";
        root.querySelector("[data-validation-status]").className="badge warn";
        try{localStorage.setItem(reportKey,JSON.stringify(report));}catch(_){}
      }
    };

    root.querySelectorAll("[data-validation-run]").forEach(button=>{
      button.addEventListener("click",()=>{
        report=runValidation(button.dataset.validationRun);
        renderReport();
        setStatus(`Validation completed: ${report.results.filter(result=>result.severity==="error").length} errors, ${report.results.filter(result=>result.severity==="warning").length} warnings.`);
      });
    });
    root.querySelector("[data-validation-severity]").addEventListener("change",event=>{
      severityFilter=event.target.value;
      renderReport();
    });
    root.querySelector("[data-validation-category]").addEventListener("change",event=>{
      categoryFilter=event.target.value;
      renderReport();
    });
    root.addEventListener("click",event=>{
      const item=event.target.closest?.("[data-validation-result]");
      if(!item||!report)return;
      const result=report.results.find(value=>value.id===item.dataset.validationResult);
      if(!result)return;
      if(result.pieceId){
        const pieceButton=[...root.querySelectorAll("[data-piece-select]")].find(button=>button.dataset.pieceId===result.pieceId);
        pieceButton?.dispatchEvent(new MouseEvent("click",{bubbles:true}));
        activePieceId=result.pieceId;
      }
      if(result.sizeId&&gradingState?.sizes?.some(size=>size.label===result.sizeId)){
        const sizeButton=[...root.querySelectorAll("[data-grade-size]")].find(button=>button.dataset.gradeSize===result.sizeId);
        sizeButton?.dispatchEvent(new MouseEvent("click",{bubbles:true}));
      }
      if(result.vertexId){
        const vertex=root.querySelector(`[data-vertex-id="${result.vertexId}"]`);
        vertex?.scrollIntoView({block:"center",inline:"center"});
        setStatus(`Navigation: selected validation vertex ${result.vertexId}.`);
      }else if(result.edgeId){
        setStatus(`Navigation: validation edge ${result.edgeId}.`);
      }else if(result.pieceId){
        setStatus(`Navigation: selected piece ${result.pieceId}.`);
      }
    });

    const storedReport=(()=>{
      try{return JSON.parse(localStorage.getItem(reportKey)||"null");}catch(_){return null;}
    })();
    if(storedReport?.results){
      report=storedReport;
      renderReport();
    }

    let lastSignature="";
    setInterval(()=>{
      const signature=JSON.stringify({
        geometry:localStorage.getItem(geometryKey),
        measurement:localStorage.getItem(measurementKey),
        seam:localStorage.getItem(seamKey),
        grading:localStorage.getItem(gradingKey)
      });
      if(lastSignature&&signature!==lastSignature)markStale();
      lastSignature=signature;
    },600);
  });
})();
