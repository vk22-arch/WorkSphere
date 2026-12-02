'use client';

import { useEffect, useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
type Project = { id:string; name:string; description:string; _count?:{tasks:number} };
type Task = { id:string; title:string; description:string; status:string; version:number; project:{name:string} };

export default function Home() {
  const [token,setToken] = useState('');
  const [email,setEmail] = useState('owner@worksphere.local');
  const [password,setPassword] = useState('ChangeMe123!');
  const [projects,setProjects] = useState<Project[]>([]);
  const [tasks,setTasks] = useState<Task[]>([]);
  const [projectName,setProjectName] = useState('');
  const [taskTitle,setTaskTitle] = useState('');
  const [selectedProject,setSelectedProject] = useState('');
  const [message,setMessage] = useState('Sign in to load your organization workspace.');

  async function request(path:string, options:RequestInit = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: { 'Content-Type':'application/json', ...(token ? {Authorization:`Bearer ${token}`} : {}), ...(options.headers || {}) }
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Request failed');
    return body;
  }
  async function login(e?:React.FormEvent) {
    e?.preventDefault();
    try {
      const data = await request('/api/v1/auth/login',{method:'POST',body:JSON.stringify({email,password})});
      setToken(data.accessToken); setMessage(`Signed in as ${data.user.name}.`);
    } catch(err) { setMessage(err instanceof Error ? err.message : 'Login failed'); }
  }
  useEffect(() => { if(token) refresh(); }, [token]);
  async function refresh() {
    try {
      const [p,t] = await Promise.all([request('/api/v1/projects'),request('/api/v1/tasks')]);
      setProjects(p.data); setTasks(t.data);
      if(p.data.length && !selectedProject) setSelectedProject(p.data[0].id);
      setMessage('Workspace loaded. Data is scoped to your organization.');
    } catch(err) { setMessage(err instanceof Error ? err.message : 'Could not load workspace'); }
  }
  async function addProject(e:React.FormEvent) {
    e.preventDefault();
    try { await request('/api/v1/projects',{method:'POST',body:JSON.stringify({name:projectName})}); setProjectName(''); await refresh(); }
    catch(err) { setMessage(err instanceof Error ? err.message : 'Could not create project'); }
  }
  async function addTask(e:React.FormEvent) {
    e.preventDefault();
    if(!selectedProject) return setMessage('Create a project first.');
    try { await request('/api/v1/tasks',{method:'POST',body:JSON.stringify({projectId:selectedProject,title:taskTitle})}); setTaskTitle(''); await refresh(); }
    catch(err) { setMessage(err instanceof Error ? err.message : 'Could not create task'); }
  }
  async function updateTask(task:Task) {
    const next = task.status === 'TODO' ? 'IN_PROGRESS' : task.status === 'IN_PROGRESS' ? 'DONE' : 'TODO';
    try {
      await request(`/api/v1/tasks/${task.id}`,{method:'PATCH',body:JSON.stringify({version:task.version,status:next})});
      await refresh();
    } catch(err) { setMessage(err instanceof Error ? err.message : 'Update failed'); }
  }
  return <main className="container">
    <header className="row" style={{justifyContent:'space-between',marginBottom:24}}>
      <div><p className="muted" style={{marginBottom:4}}>MULTI-TENANT WORKSPACE</p><h1 style={{fontSize:32,fontWeight:800,margin:0}}>WorkSphere</h1></div>
      {token && <button className="btn" onClick={()=>{setToken('');setProjects([]);setTasks([]);setMessage('Signed out locally.');}}>Sign out</button>}
    </header>
    <p className="muted">{message}</p>
    {!token ? <section className="panel" style={{maxWidth:440,marginTop:20}}>
      <h2 style={{fontSize:20,fontWeight:700}}>Sign in</h2>
      <form onSubmit={login}>
        <label>Email<input className="field" type="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
        <label>Password<input className="field" type="password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>
        <button className="btn">Sign in</button>
      </form>
      <p className="muted" style={{fontSize:13}}>Local demo: owner@worksphere.local / ChangeMe123!</p>
    </section> : <>
      <section className="grid" style={{marginTop:20}}>
        <div className="panel"><p className="muted">Projects</p><strong style={{fontSize:30}}>{projects.length}</strong></div>
        <div className="panel"><p className="muted">Tasks</p><strong style={{fontSize:30}}>{tasks.length}</strong></div>
        <div className="panel"><p className="muted">Completed</p><strong style={{fontSize:30}}>{tasks.filter(t=>t.status==='DONE').length}</strong></div>
      </section>
      <section className="grid" style={{marginTop:18}}>
        <div className="panel"><h2 style={{fontSize:18,fontWeight:700}}>Create project</h2>
          <form onSubmit={addProject}><input className="field" placeholder="Project name" value={projectName} onChange={e=>setProjectName(e.target.value)} minLength={2} required /><button className="btn">Add project</button></form>
          <h3 style={{marginTop:20,fontWeight:700}}>Your projects</h3>
          {projects.map(p=><div className="task" key={p.id}><strong>{p.name}</strong><p className="muted">{p.description || 'No description'} · {p._count?.tasks ?? 0} tasks</p></div>)}
        </div>
        <div className="panel"><h2 style={{fontSize:18,fontWeight:700}}>Create task</h2>
          <form onSubmit={addTask}><select className="field" value={selectedProject} onChange={e=>setSelectedProject(e.target.value)} required><option value="">Select project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input className="field" placeholder="Task title" value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} minLength={2} required /><button className="btn">Add task</button></form>
          <h3 style={{marginTop:20,fontWeight:700}}>Recent tasks</h3>
          {tasks.map(t=><div className="task" key={t.id}><div className="row" style={{justifyContent:'space-between'}}><strong>{t.title}</strong><button className="btn" onClick={()=>updateTask(t)}>Move status</button></div><p className="muted">{t.project.name} · {t.status} · version {t.version}</p></div>)}
        </div>
      </section>
      <p className="muted" style={{fontSize:13,marginTop:18}}>Task status changes use a version number. A stale update is rejected by the API with HTTP 409 instead of silently overwriting another user's change.</p>
    </>}
  </main>;
}
