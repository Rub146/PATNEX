(() => {
  const providerKey="patnex-version-b-ai-provider-v1";
  const conversationPrefix="patnex-version-b-ai-conversation-v1:";
  const keys={
    geometry:"patnex-version-b-geometry-v1",
    measurements:"patnex-version-b-measurements-v1",
    seams:"patnex-version-b-seam-allowances-v1",
    grading:"patnex-version-b-grading-v1",
    features:"patnex-version-b-pattern-features-v1",
    validation:"patnex-version-b-validation-v1",
    advanced:"patnex-version-b-advanced-workflow-v1",
    export:"patnex-version-b-export-settings-v1"
  };
  const clone=value=>JSON.parse(JSON.stringify(value));
  const loadJson=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||"null")||clone(fallback);}catch(_){return clone(fallback);}};
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));

  class AIProvider {
    constructor(){
      this.config=loadJson(providerKey,{provider:"none",endpoint:"",configured:false,consent:false});
    }
    get status(){
      return this.config.configured&&this.config.endpoint&&this.config.consent?"configured":"unavailable";
    }
    async chat(prompt,context){
      if(this.status==="unavailable"){
        return{ok:false,kind:"unavailable",message:"Real AI provider is not configured. No project data was sent externally."};
      }
      if(!this.config.endpoint.startsWith("/")&&!/^https?:\/\//i.test(this.config.endpoint)){
        return{ok:false,kind:"error",message:"Provider endpoint is invalid."};
      }
      try{
        const response=await fetch(this.config.endpoint,{
          method:"POST",
          headers:{"Content-Type":"application/json"},
          body:JSON.stringify({prompt,context})
        });
        if(!response.ok)return{ok:false,kind:"error",message:`Provider returned HTTP ${response.status}.`};
        const payload=await response.json();
        if(typeof payload.message==="string")return{ok:true,message:payload.message};
        if(typeof payload.text==="string")return{ok:true,message:payload.text};
        return{ok:false,kind:"error",message:"Provider response did not contain text."};
      }catch(error){
        return{ok:false,kind:"error",message:`Provider connection failed: ${error.message}`};
      }
    }
  }

  document.addEventListener("DOMContentLoaded",()=>{
    const root=document.querySelector("[data-screen='ai-assistant']");
    if(!root)return;
    const content=root.querySelector(".content");
    if(!content)return;
    const provider=new AIProvider();
    const project=window.PATNEX_PROJECTS?.activeProject?.()||null;
    const projectId=project?.id||"none";
    const conversationKey=`${conversationPrefix}${projectId}`;
    let conversation=loadJson(conversationKey,[]);
    let selectedPieceIds=[];

    const contextFor=(scope)=>{
      const model=loadJson(keys.geometry,{pieces:[]});
      const measurement=loadJson(keys.measurements,{measurements:[],constraints:[],calibration:null});
      const seamState=loadJson(keys.seams,{configs:{}});
      const grading=loadJson(keys.grading,{baseSize:"",activeSize:"",sizes:[],rules:{}});
      const featureState=loadJson(keys.features,{pieces:{}});
      const validation=loadJson(keys.validation,{stale:false,results:[]});
      const advanced=loadJson(keys.advanced,{groups:[],relationships:[],designNotes:[]});
      const exportSettings=loadJson(keys.export,{});
      let pieces=model.pieces||[];
      if(scope==="selected"&&selectedPieceIds.length){
        const selected=new Set(selectedPieceIds);
        pieces=pieces.filter(piece=>selected.has(piece.id));
      }
      return{
        project:{id:project?.id||null,name:project?.name||null,description:project?.description||"",category:project?.category||"",baseSize:project?.baseSize||null},
        pieces:pieces.map(piece=>({
          id:piece.id,name:piece.name,closed:!!piece.closed,
          vertexCount:(piece.vertices||[]).length,
          edgeCount:(piece.edges||[]).length,
          curveCount:(piece.curves||[]).length
        })),
        measurement:{
          calibrated:!!measurement.calibration,
          calibration:measurement.calibration||null,
          count:(measurement.measurements||[]).length
        },
        seamConfigs:Object.fromEntries(pieces.map(piece=>[piece.id,seamState.configs?.[piece.id]||null])),
        grading:{
          baseSize:grading.baseSize||null,
          activeSize:grading.activeSize||null,
          sizes:(grading.sizes||[]).map(size=>size.label),
          pieceRuleCounts:Object.fromEntries(pieces.map(piece=>[piece.id,Object.keys(grading.rules?.[piece.id]||{}).length]))
        },
        features:Object.fromEntries(pieces.map(piece=>[piece.id,featureState.pieces?.[piece.id]||null])),
        validation:{stale:!!validation.stale,results:(validation.results||[]).filter(result=>!result.pieceId||pieces.some(piece=>piece.id===result.pieceId)).slice(0,50)},
        advanced:{
          relationships:(advanced.relationships||[]).filter(rel=>pieces.some(piece=>piece.id===rel.pieceA||piece.id===rel.pieceB)),
          groups:(advanced.groups||[]).filter(group=>group.pieceIds?.some(id=>pieces.some(piece=>piece.id===id))),
          designNotes:(advanced.designNotes||[]).filter(note=>!note.pieceId||pieces.some(piece=>piece.id===note.pieceId))
        },
        exportSettings
      };
    };

    const contextLabel=context=>{
      const names=context.pieces.map(piece=>piece.name||piece.id);
      return`${esc(context.project.name||"No active project")} · ${names.length?names.map(esc).join(", "):"No pieces selected"}`;
    };

    const suggestionsFor=context=>{
      const output=[];
      if(!context.project.id){
        output.push({title:"Create or open a project",severity:"high",kind:"informational",reason:"Confirmed: no active project is available.",action:"Open or create a project before requesting project-specific analysis.",piece:null});
      }
      context.pieces.forEach(piece=>{
        if(piece.curveCount===0){
          output.push({title:"Review whether curved boundaries are needed",severity:"info",kind:"informational",reason:`Confirmed: ${piece.name||piece.id} has no curves. This is not an error.`,action:"Review the intended construction outline.",piece:piece.id});
        }
        if(!context.features[piece.id]?.features?.length){
          output.push({title:"Review missing pattern features",severity:"medium",kind:"informational",reason:`Confirmed: no pattern features are stored for ${piece.name||piece.id}.`,action:"Check whether notches, darts, grainlines or annotations are required.",piece:piece.id});
        }
        const seam=context.seamConfigs[piece.id];
        if(seam?.enabled&&!context.measurement.calibrated){
          output.push({title:"Calibrate before final seam review",severity:"high",kind:"informational",reason:`Confirmed: seam allowance is enabled for ${piece.name||piece.id}, but calibration is missing.`,action:"Create project calibration before relying on physical dimensions.",piece:piece.id});
        }
      });
      if(!context.measurement.calibrated){
        output.push({title:"Review project calibration",severity:"high",kind:"informational",reason:"Confirmed: no project calibration is available.",action:"Set a two-vertex calibration reference.",piece:null});
      }
      const warningResults=context.validation.results.filter(result=>result.severity==="warning"||result.severity==="error");
      if(warningResults.length){
        output.push({title:"Address validation findings",severity:"high",kind:"informational",reason:`Confirmed: ${warningResults.length} warning/error validation result(s) are available.`,action:"Review the affected pieces in Pattern Check or validation.",piece:warningResults.map(result=>result.pieceId).find(Boolean)||null});
      }
      context.advanced.relationships.forEach(rel=>{
        if(rel.broken){
          output.push({title:"Repair or remove broken seam relationship",severity:"high",kind:"informational",reason:`Confirmed: relationship ${rel.id} is broken or references changed geometry.`,action:"Re-select valid edges or remove the obsolete relationship.",piece:rel.pieceA||null});
        }
      });
      output.push({title:"Review export preparation",severity:"medium",kind:"informational",reason:"Confirmed: export settings and calibration can affect final output.",action:"Verify size, piece range, seam allowance and 100% browser scaling.",piece:null});
      return output;
    };

    const analyze=(query,context)=>{
      const text=query.toLowerCase();
      const pieces=context.pieces;
      const sections=[];
      if(!pieces.length){
        sections.push({type:"Confirmed facts",text:"No pattern pieces are available in the current context."});
        sections.push({type:"Unsupported assumptions",text:"Geometry, fit and construction conclusions cannot be confirmed without piece data."});
      }else if(text.includes("summar")||text.includes("explain this pattern")){
        sections.push({type:"Confirmed facts",text:`The context contains ${pieces.length} piece(s): ${pieces.map(piece=>`${piece.name||piece.id} (${piece.vertexCount} vertices, ${piece.edgeCount} edges, ${piece.curveCount} curves)`).join("; ")}.`});
        sections.push({type:"Suggestions",text:"Review boundaries, features, seam allowance, grading and validation before export."});
      }
      if(text.includes("measurement")||text.includes("available")||text.includes("missing")){
        sections.push({type:"Confirmed facts",text:context.measurement.calibrated?`Calibration is available: ${context.measurement.calibration.scaleMmPerModelUnit} mm/model unit. ${context.measurement.count} measurement definition(s) are stored.`:"No project calibration is confirmed."});
      }
      if(text.includes("seam")&&text.includes("length")){
        const relationships=context.advanced.relationships;
        sections.push({type:"Confirmed facts",text:relationships.length?relationships.map(rel=>`${rel.pieceA}/${rel.edgeA} compared with ${rel.pieceB}/${rel.edgeB}: ${Number(rel.difference||0).toFixed(1)} unit difference, ${Number(rel.percentage||0).toFixed(1)}%, ${rel.compatibility||"unclassified"}.`).join(" "):"No saved seam relationship is available in the selected context."});
      }
      if(text.includes("broken")){
        const broken=context.advanced.relationships.filter(rel=>rel.broken);
        sections.push({type:"Confirmed facts",text:broken.length?broken.map(rel=>`${rel.id}: ${rel.reason||"piece or edge reference is no longer valid"}.`).join(" "):"No broken seam relationship is confirmed in the selected context."});
      }
      if(text.includes("allowance")){
        const enabled=pieces.filter(piece=>context.seamConfigs[piece.id]?.enabled);
        sections.push({type:"Confirmed facts",text:enabled.length?`Seam allowance is enabled for ${enabled.map(piece=>piece.name||piece.id).join(", ")}.`:"No enabled seam allowance is confirmed for the selected pieces."});
        if(!context.measurement.calibrated)sections.push({type:"Potential problems",text:"Physical seam allowance dimensions cannot be confirmed without calibration."});
      }
      if(text.includes("grading")||text.includes("base pattern")||text.includes("graded")){
        sections.push({type:"Confirmed facts",text:`Base size: ${context.grading.baseSize||"not stored"}; active size: ${context.grading.activeSize||"not stored"}; sizes: ${context.grading.sizes.join(", ")||"none"}.`});
        sections.push({type:"Confirmed facts",text:pieces.map(piece=>`${piece.name||piece.id}: ${context.grading.pieceRuleCounts[piece.id]||0} vertex rule entries.`).join(" ")});
      }
      if(text.includes("validation")||text.includes("warning")){
        const warnings=context.validation.results.filter(result=>result.severity==="warning"||result.severity==="error");
        sections.push({type:"Confirmed facts",text:context.validation.results.length?`${warnings.length} warning/error result(s) and ${context.validation.results.filter(result=>result.severity==="passed").length} passed result(s) are stored.`:"No validation report results are available."});
        warnings.slice(0,5).forEach(result=>sections.push({type:"Potential problems",text:`${result.message}${result.action?` Suggested action: ${result.action}`:""}`}));
      }
      if(text.includes("export")){
        sections.push({type:"Confirmed facts",text:`Export format: ${context.exportSettings.format||"not stored"}; piece range: ${context.exportSettings.pieceRange||"not stored"}; size: ${context.exportSettings.size||"not stored"}; scale: ${context.exportSettings.scale||"not stored"}%.`});
        sections.push({type:"Suggestions",text:"Verify calibration and 100% browser scaling before printing."});
      }
      if(text.includes("missing")||text.includes("incomplete")){
        pieces.forEach(piece=>{
          if(!context.features[piece.id]?.features?.length)sections.push({type:"Missing or incomplete information",text:`${piece.name||piece.id}: no pattern features are stored.`});
        });
        if(!context.measurement.calibrated)sections.push({type:"Missing or incomplete information",text:"No project calibration is confirmed."});
        if(!context.validation.results.length)sections.push({type:"Missing or incomplete information",text:"No validation report is available."});
      }
      if(!sections.length){
        sections.push({type:"Confirmed facts",text:`The project context contains ${pieces.length} selected piece(s).`});
        sections.push({type:"Suggestions",text:"Try: summarize my current pattern, explain this pattern piece, or what should I review before exporting?"});
        sections.push({type:"Unsupported assumptions",text:"A detailed construction conclusion cannot be confirmed without specific project data."});
      }
      return sections;
    };

    content.innerHTML=`
      <div class="pagehead"><div><div class="kicker">PATTERN / ASSISTED REVIEW</div><h1>AI Assistant</h1><p class="subhead">Read-only, project-aware analysis with an explicit provider boundary.</p></div><span class="badge warn" data-ai-provider-status>${provider.status==="configured"?"Provider configured":"Provider unavailable"}</span></div>
      <div class="ai-layout">
        <section class="panel ai-conversation-panel">
          <div class="panel-hd"><div><h2>Assistant conversation</h2><span class="eyebrow" data-ai-context>Context loading…</span></div><button type="button" class="btn sm" data-ai-clear>Clear conversation</button></div>
          <div class="ai-conversation" data-ai-conversation aria-live="polite"></div>
          <form class="ai-input-row" data-ai-form>
            <textarea class="control" rows="2" data-ai-input maxlength="1000" placeholder="Ask about this pattern…"></textarea>
            <button type="button" class="btn sm" data-ai-suggestions>Suggestions</button>
            <button type="submit" class="btn primary" data-ai-send>Send</button>
          </form>
        </section>
        <aside class="panel ai-context-panel">
          <div class="panel-hd"><h2>Context & Safety</h2><span class="badge" data-ai-context-count>0 pieces</span></div>
          <div class="panel-bd ai-context-body">
            <div class="field"><label for="ai-piece-context">Piece context</label><select id="ai-piece-context" class="control" data-ai-piece-context><option value="all">All project pieces</option></select></div>
            <div class="ai-provider-state"><b>AI provider</b><p class="tiny muted" data-ai-provider-message>No real AI provider is configured. This workspace provides deterministic project-data analysis only.</p></div>
            <div class="field"><label for="ai-provider-endpoint">Secure provider endpoint</label><input id="ai-provider-endpoint" class="control" data-ai-provider-endpoint placeholder="/api/patnex-ai/chat"></div>
            <button type="button" class="btn sm" data-ai-provider-save>Save provider boundary</button>
            <label class="checkline"><input type="checkbox" data-ai-provider-consent ${provider.status==="configured"?"checked":"disabled"}> Allow selected project context to be sent to the configured provider</label>
            <div class="ai-limitations note">Responses are review aids, not production certification or professional fitting verification.</div>
            <div data-ai-suggestions-panel></div>
          </div>
        </aside>
      </div>
    `;

    const conversationEl=content.querySelector("[data-ai-conversation]");
    const contextEl=content.querySelector("[data-ai-context]");
    const pieceSelect=content.querySelector("[data-ai-piece-context]");
    const suggestionsPanel=content.querySelector("[data-ai-suggestions-panel]");

    const refreshPieces=()=>{
      const model=loadJson(keys.geometry,{pieces:[]});
      pieceSelect.innerHTML='<option value="all">All project pieces</option>'+model.pieces.map(piece=>`<option value="${esc(piece.id)}">${esc(piece.name||piece.id)}</option>`).join("");
    };
    const updateContext=()=>{
      if(pieceSelect.value==="all")selectedPieceIds=[];else selectedPieceIds=[pieceSelect.value];
      const context=contextFor(pieceSelect.value==="all"?"all":"selected");
      contextEl.textContent=contextLabel(context);
      content.querySelector("[data-ai-context-count]").textContent=`${context.pieces.length} piece${context.pieces.length===1?"":"s"}`;
      return context;
    };
    const persist=()=>localStorage.setItem(conversationKey,JSON.stringify(conversation.slice(-40)));
    const renderConversation=()=>{
      if(!conversation.length){
        conversationEl.innerHTML='<div class="ai-empty"><b>Ready for project-aware analysis</b><p class="tiny muted">Ask a pattern question or generate review suggestions. No geometry will be changed.</p></div>';
        return;
      }
      conversationEl.innerHTML=conversation.map(turn=>{
        if(turn.role==="user")return`<div class="ai-message user"><b>You</b><p>${esc(turn.text)}</p></div>`;
        const sections=(turn.sections||[]).map(section=>`<div class="ai-response-section"><b>${esc(section.type)}</b><p>${esc(section.text)}</p></div>`).join("");
        return`<div class="ai-message assistant"><b>Pattern Analysis</b>${sections||`<p>${esc(turn.text)}</p>`}<small>Deterministic project-data analysis · no geometry modified</small></div>`;
      }).join("");
      conversationEl.scrollTop=conversationEl.scrollHeight;
    };
    const renderSuggestions=context=>{
      const suggestions=suggestionsFor(context);
      suggestionsPanel.querySelectorAll("[data-action-proposal]").forEach(element=>element.remove());
      suggestionsPanel.innerHTML=`<div class="ai-suggestions"><h3>Review suggestions</h3>${suggestions.map((suggestion,index)=>`
        <article class="ai-suggestion">
          <div class="between"><b>${esc(suggestion.title)}</b><span class="badge ${suggestion.severity==="high"?"warn":suggestion.severity==="medium"?"coral":""}">${esc(suggestion.severity)}</span></div>
          <p>${esc(suggestion.reason)}</p><small>${esc(suggestion.action)}</small>
          ${suggestion.piece?`<div class="tiny muted">Related piece: ${esc(suggestion.piece)}</div>`:""}
          <button type="button" class="btn sm" data-proposal-review="${index}">Review proposal</button>
        </article>`).join("")}</div>`;
    };

    refreshPieces();
    const initialContext=updateContext();
    renderConversation();
    renderSuggestions(initialContext);
    const endpointInput=content.querySelector("[data-ai-provider-endpoint]");
    endpointInput.value=provider.config.endpoint||"";

    pieceSelect.addEventListener("change",()=>{
      const context=updateContext();
      renderSuggestions(context);
    });
    content.querySelector("[data-ai-clear]").addEventListener("click",()=>{
      conversation=[];persist();renderConversation();
    });
    content.querySelector("[data-ai-suggestions]").addEventListener("click",()=>renderSuggestions(updateContext()));
    content.querySelector("[data-ai-form]").addEventListener("submit",async event=>{
      event.preventDefault();
      const input=content.querySelector("[data-ai-input]");
      const query=input.value.trim();
      if(!query)return;
      conversation.push({role:"user",text:query});
      renderConversation();
      input.value="";
      const context=updateContext();
      const send=content.querySelector("[data-ai-send]");
      send.disabled=true;
      let sections;
      if(provider.status==="configured"){
        const result=await provider.chat(query,context);
        if(result.ok){
          sections=[{type:"Configured provider response",text:result.message},{type:"Context used",text:contextLabel(context)}];
        }else{
          sections=[{type:"Provider unavailable",text:result.message},{type:"Local project analysis",text:analyze(query,context).map(section=>`${section.type}: ${section.text}`).join(" ")}];
        }
      }else{
        sections=analyze(query,context);
        sections.push({type:"Provider state",text:"No real AI provider is configured. This is deterministic project-data analysis, not model-generated output."});
      }
      conversation.push({role:"assistant",sections});
      persist();
      renderConversation();
      send.disabled=false;
    });
    content.querySelector("[data-ai-provider-save]").addEventListener("click",()=>{
      const endpoint=endpointInput.value.trim();
      if(!endpoint||(!endpoint.startsWith("/")&&!/^https?:\/\//i.test(endpoint))){
        endpointInput.setCustomValidity("Enter a same-origin path or HTTP(S) provider endpoint.");
        endpointInput.reportValidity();
        return;
      }
      endpointInput.setCustomValidity("");
      provider.config={provider:"configured",endpoint,configured:true,consent:false};
      localStorage.setItem(providerKey,JSON.stringify(provider.config));
      content.querySelector("[data-ai-provider-consent]").disabled=false;
      content.querySelector("[data-ai-provider-status]").textContent="Provider saved";
      content.querySelector("[data-ai-provider-status]").className="badge coral";
      content.querySelector("[data-ai-provider-message]").textContent="Endpoint saved locally. External context is disabled until explicit consent is enabled.";
    });
    content.querySelector("[data-ai-provider-consent]").addEventListener("change",event=>{
      provider.config.consent=event.target.checked;
      localStorage.setItem(providerKey,JSON.stringify(provider.config));
      content.querySelector("[data-ai-provider-status]").textContent=provider.status==="configured"?"Provider configured":"Provider unavailable";
      content.querySelector("[data-ai-provider-status]").className=`badge ${provider.status==="configured"?"coral":"warn"}`;
      content.querySelector("[data-ai-provider-message]").textContent=event.target.checked?"Consent enabled. Provider requests may include the selected project context.":"External context consent is disabled.";
    });
    suggestionsPanel.addEventListener("click",event=>{
      const review=event.target.closest("[data-proposal-review]");
      if(review){
        const suggestion=suggestionsFor(updateContext())[Number(review.dataset.proposalReview)];
        suggestionsPanel.querySelectorAll("[data-action-proposal]").forEach(element=>element.remove());
        suggestionsPanel.insertAdjacentHTML("beforeend",`
          <div class="ai-action-proposal" data-action-proposal>
            <b>Review proposal</b><p>${esc(suggestion.title)}</p>
            <small>${esc(suggestion.reason)} ${esc(suggestion.action)}</small>
            <div class="tiny muted">Informational proposal: no geometry change is available.</div>
            <button type="button" class="btn sm" data-proposal-cancel>Cancel</button>
          </div>
        `);
      }
      if(event.target.closest("[data-proposal-cancel]")){
        suggestionsPanel.querySelector("[data-action-proposal]")?.remove();
      }
    });
  });
})();
