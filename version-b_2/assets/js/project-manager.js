(() => {
  const registryKey="patnex-version-b-projects-v1";
  const activeKey="patnex-version-b-active-project-v1";
  const deletionTombstoneKey="patnex-version-b-delete-all-tombstone-v1";
  const legacyKeys=[
    "patnex-version-b-geometry-v1",
    "patnex-version-b-measurements-v1",
    "patnex-version-b-seam-allowances-v1",
    "patnex-version-b-grading-v1",
    "patnex-version-b-pattern-features-v1",
    "patnex-version-b-validation-v1",
    "patnex-version-b-geometry-history-v1",
    "patnex-version-b-export-settings-v1",
    "patnex-version-b-advanced-workflow-v1",
    "patnex-version-b-military-templates-v1",
    "patnex-version-b-measurement-profiles-v1",
    "patnex-version-b-measurement-entry-v1",
    "patnex-version-b-usability-sessions-v1",
    "patnex-version-b-generated-drafts-v1"
  ];

  const clone=value=>JSON.parse(JSON.stringify(value));
  const now=()=>new Date().toISOString();
  const uid=()=>`PRJ-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;
  const readJson=(key,fallback)=>{try{const value=localStorage.getItem(key);return value?JSON.parse(value):clone(fallback);}catch(_){return clone(fallback);}};
  const writeJson=(key,value)=>localStorage.setItem(key,JSON.stringify(value));

  const loadRegistry=()=>{
    const registry=readJson(registryKey,{version:1,projects:[],activeProjectId:null});
    registry.projects ||= [];
    registry.version ||= 1;
    return registry;
  };
  const saveRegistry=registry=>writeJson(registryKey,registry);
  const getActiveId=()=>{
    const registry=loadRegistry();
    return localStorage.getItem(activeKey)||registry.activeProjectId||(registry.projects[0]?.id||null);
  };

  const legacyBackup=()=>{
    const backup={version:1,createdAt:now(),source:"legacy-global-storage",data:{}};
    legacyKeys.forEach(key=>{
      const value=localStorage.getItem(key);
      if(value!==null)backup.data[key]=value;
    });
    if(Object.keys(backup.data).length)writeJson("patnex-version-b-legacy-backup-v1",backup);
  };

  const migrateLegacy=()=>{
    const registry=loadRegistry();
    if(registry.projects.length)return registry;
    if(localStorage.getItem(deletionTombstoneKey)==="1")return registry;
    const legacyPresent=legacyKeys.some(key=>localStorage.getItem(key)!==null);
    if(!legacyPresent)return registry;
    legacyBackup();
    const project={
      id:uid(),
      name:"Migrated PATNEX Project",
      description:"Safely migrated from existing Version B local storage.",
      category:"Military pattern",
      baseSize:"M",
      status:"Draft",
      createdAt:now(),
      lastModified:now(),
      data:{}
    };
    legacyKeys.forEach(key=>{
      const value=localStorage.getItem(key);
      if(value!==null){
        try{project.data[key]=JSON.parse(value);}catch(_){project.data[key]=value;}
      }
    });
    registry.projects=[project];
    registry.activeProjectId=project.id;
    saveRegistry(registry);
    localStorage.setItem(activeKey,project.id);
    return registry;
  };

  const activeProject=()=>loadRegistry().projects.find(project=>project.id===getActiveId())||null;
  const saveActiveProject=()=>{
    const registry=loadRegistry();
    const active=activeProject();
    if(!active)return;
    active.lastModified=now();
    active.data ||= {};
    legacyKeys.forEach(key=>{
      const value=localStorage.getItem(key);
      if(value!==null){
        try{active.data[key]=JSON.parse(value);}catch(_){active.data[key]=value;}
      }
    });
    const index=registry.projects.findIndex(project=>project.id===active.id);
    if(index>=0)registry.projects[index]=active;
    saveRegistry(registry);
  };
  const openProject=(id)=>{
    const registry=loadRegistry();
    const project=registry.projects.find(item=>item.id===id);
    if(!project)return false;
    saveActiveProject();
    registry.activeProjectId=id;
    saveRegistry(registry);
    localStorage.setItem(activeKey,id);
    legacyKeys.forEach(key=>localStorage.removeItem(key));
    legacyKeys.forEach(key=>{
      const value=project.data?.[key];
      if(value!==undefined&&value!==null)localStorage.setItem(key,typeof value==="string"?value:JSON.stringify(value));
    });
    return true;
  };
  const createProject=(name,description="",category="Military pattern",baseSize="M")=>{
    const registry=loadRegistry();
    saveActiveProject();
    localStorage.removeItem(deletionTombstoneKey);
    const id=uid();
    const project={
      id,name:name.trim()||"Untitled military pattern",description,category,baseSize,status:"Draft",
      createdAt:now(),lastModified:now(),data:{}
    };
    registry.projects.push(project);
    registry.activeProjectId=id;
    saveRegistry(registry);
    localStorage.setItem(activeKey,id);
    legacyKeys.forEach(key=>localStorage.removeItem(key));
    return project;
  };
  const renameProject=(id,name)=>{
    const registry=loadRegistry();
    const project=registry.projects.find(item=>item.id===id);
    if(!project||!name?.trim())return false;
    project.name=name.trim();project.lastModified=now();
    saveRegistry(registry);
    return true;
  };
  const duplicateProject=(id)=>{
    const registry=loadRegistry();
    const source=registry.projects.find(item=>item.id===id);
    if(!source)return null;
    saveActiveProject();
    const copy=clone(source);
    copy.id=uid();copy.name=`${source.name} Copy`;copy.createdAt=now();copy.lastModified=now();
    copy.data=clone(source.data||{});
    registry.projects.push(copy);
    saveRegistry(registry);
    return copy;
  };
  const deleteProject=(id)=>{
    const registry=loadRegistry();
    const index=registry.projects.findIndex(project=>project.id===id);
    if(index<0)return false;
    const deletingActive=registry.activeProjectId===id||localStorage.getItem(activeKey)===(id);
    registry.projects.splice(index,1);
    if(registry.activeProjectId===id){
      registry.activeProjectId=registry.projects[0]?.id||null;
      if(registry.activeProjectId){
        localStorage.setItem(activeKey,registry.activeProjectId);
        const next=registry.projects.find(project=>project.id===registry.activeProjectId);
        legacyKeys.forEach(key=>localStorage.removeItem(key));
        legacyKeys.forEach(key=>{
          const value=next?.data?.[key];
          if(value!==undefined&&value!==null)localStorage.setItem(key,typeof value==="string"?value:JSON.stringify(value));
        });
      }else{
        localStorage.removeItem(activeKey);
        if(deletingActive)legacyKeys.forEach(key=>localStorage.removeItem(key));
      }
    }
    if(registry.projects.length===0)localStorage.setItem(deletionTombstoneKey,"1");
    else localStorage.removeItem(deletionTombstoneKey);
    saveRegistry(registry);
    return true;
  };
  const exportProject=(id)=>{
    const registry=loadRegistry();
    const project=registry.projects.find(item=>item.id===id);
    if(!project)return null;
    saveActiveProject();
    return {
      format:"PATNEX_PROJECT",
      version:1,
      exportedAt:now(),
      project:clone(project)
    };
  };
  const importProject=(payload,newName)=>{
    if(!payload||payload.format!== "PATNEX_PROJECT"||!payload.project?.id||!payload.project?.name)return null;
    localStorage.removeItem(deletionTombstoneKey);
    const registry=loadRegistry();
    const project=clone(payload.project);
    project.id=uid();
    project.name=newName?.trim()||`${project.name} Imported`;
    project.createdAt=now();
    project.lastModified=now();
    project.data ||= {};
    registry.projects.push(project);
    saveRegistry(registry);
    return project;
  };

  migrateLegacy();
  window.PATNEX_PROJECTS={
    loadRegistry,saveRegistry,getActiveId,activeProject,saveActiveProject,openProject,
    createProject,renameProject,duplicateProject,deleteProject,exportProject,importProject,
    migrateLegacy
  };

  window.addEventListener("beforeunload",()=>{
    try{saveActiveProject();}catch(_){}
  });

})();
