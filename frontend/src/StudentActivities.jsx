import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import "./StudentActivities.css";

const nameOf = (s) => [s?.firstname, s?.lastname].filter(Boolean).join(" ") || s?.studentid || "Student";

export default function StudentActivities({ student }) {
  const [activities,setActivities]=useState([]);
  const [studentRecord,setStudentRecord]=useState(null);
  const [members,setMembers]=useState([]);
  const [selected,setSelected]=useState(null);
  const [target,setTarget]=useState(null);
  const [levels,setLevels]=useState({});
  const [submitted,setSubmitted]=useState({});
  const [results,setResults]=useState([]);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  const load = useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const {data:authData,error:authError}=await supabase.auth.getUser();
      if(authError)throw authError;
      if(!authData.user)throw new Error("Your student session has expired. Please sign in again.");
      const {data:s,error:studentError}=await supabase.from("students").select("id,studentid,firstname,lastname,year_level,section,yearandsection").eq("auth_user_id",authData.user.id).single();
      if(studentError)throw studentError;
      setStudentRecord(s);
      const {data:rows,error:activityError}=await supabase.from("activity_projects").select("id,title,description,year_and_section,school_year,semester,activity_type,status,due_at,teaching_subject_id,teaching_subjects(subject_code,subject_title),activity_rubric_criteria(id,title,description,sort_order,activity_rubric_levels(id,label,points,description,sort_order)),activity_groups(id,group_no,activity_group_members(id,student_id,students(id,studentid,firstname,lastname)))").eq("status","published").order("created_at",{ascending:false});
      if(activityError)throw activityError;
      const mine=(rows||[]).filter(a=>(a.activity_groups||[]).some(g=>(g.activity_group_members||[]).some(m=>m.student_id===s.id)));
      setActivities(mine);
      const {data:evaluations,error:evaluationError}=await supabase.from("activity_peer_evaluations").select("id,activity_id,evaluator_student_id,evaluated_student_id,activity_peer_scores(criterion_id,points,level_id)").eq("evaluator_student_id",s.id);
      if(evaluationError)throw evaluationError;
      setSubmitted(evaluations||[]);
      const {data:received,error:receivedError}=await supabase.from("activity_peer_evaluations").select("id,activity_id,evaluator_student_id,evaluated_student_id,activity_peer_scores(criterion_id,points)").eq("evaluated_student_id",s.id);
      if(receivedError)throw receivedError;
      setResults(received||[]);
    }catch(e){setError(e.message||"Unable to load activities.");}
    finally{setLoading(false);}
  },[]);
  useEffect(()=>{load();},[load]);

  const openActivity=(activity)=>{
    setSelected(activity);setTarget(null);setMembers([]);setLevels({});setError("");setNotice("");
    const group=(activity.activity_groups||[]).find(g=>(g.activity_group_members||[]).some(m=>m.student_id===studentRecord?.id));
    setMembers((group?.activity_group_members||[]).filter(m=>m.student_id!==studentRecord?.id).map(m=>m.students).filter(Boolean));
  };
  const openPeer=(peer)=>{
    setTarget(peer);setError("");setNotice("");
    const existing=submitted.find(e=>e.activity_id===selected.id&&e.evaluated_student_id===peer.id);
    const initial={};
    (selected.activity_rubric_criteria||[]).forEach(c=>{
      const score=existing?.activity_peer_scores?.find(x=>x.criterion_id===c.id);
      if(score)initial[c.id]=score.level_id;
    });
    setLevels(initial);
  };
  const submit=async()=>{
    if(!target||!selected||!studentRecord)return;
    const criteria=selected.activity_rubric_criteria||[];
    if(criteria.some(c=>!levels[c.id])){setError("Choose a performance level for every criterion before submitting.");return;}
    setSaving(true);setError("");setNotice("");
    try{
      let evaluation=submitted.find(e=>e.activity_id===selected.id&&e.evaluated_student_id===target.id);
      if(evaluation){
        const {error:e}=await supabase.from("activity_peer_evaluations").update({submitted_at:new Date().toISOString()}).eq("id",evaluation.id);
        if(e)throw e;
      }else{
        const {data,error:e}=await supabase.from("activity_peer_evaluations").insert({activity_id:selected.id,evaluator_student_id:studentRecord.id,evaluated_student_id:target.id}).select("id").single();
        if(e)throw e;evaluation={id:data.id};
      }
      const rows=criteria.map(c=>{const level=c.activity_rubric_levels.find(l=>l.id===levels[c.id]);return {evaluation_id:evaluation.id,criterion_id:c.id,level_id:level.id,points:Number(level.points)};});
      const {error:deleteError}=await supabase.from("activity_peer_scores").delete().eq("evaluation_id",evaluation.id);
      if(deleteError)throw deleteError;
      const {error:insertError}=await supabase.from("activity_peer_scores").insert(rows);
      if(insertError)throw insertError;
      setNotice("Your peer evaluation has been submitted.");
      await load();setTarget(null);
    }catch(e){setError(e.message||"Unable to submit evaluation.");}
    finally{setSaving(false);}
  };

  const myTotals=useMemo(()=>{
    if(!selected||!studentRecord)return [];
    return (selected.activity_rubric_criteria||[]).map(c=>{
      const receivedForActivity=results.filter(e=>e.activity_id===selected.id);
      const scores=receivedForActivity.map(e=>e.activity_peer_scores?.find(s=>s.criterion_id===c.id)?.points).filter(v=>v!==undefined&&v!==null);
      return {criterion:c.title,average:scores.length?scores.reduce((a,b)=>a+Number(b),0)/scores.length:null,count:scores.length};
    });
  },[selected,studentRecord,results]);

  if(loading)return <section className="sa-page"><p>Loading your activities…</p></section>;
  return <section className="sa-page">
    <header className="sa-header"><div><span>STUDENT WORKSPACE</span><h1>Activities &amp; Peer Grading</h1><p>Review published activities and evaluate your groupmates using your instructor's rubric.</p></div><button onClick={load} className="sa-outline">Refresh</button></header>
    {error&&<div className="sa-error" role="alert">{error}</div>}{notice&&<div className="sa-success">{notice}</div>}
    {!selected?<div className="sa-cards">{activities.length?activities.map(a=>{
      const group=(a.activity_groups||[]).find(g=>(g.activity_group_members||[]).some(m=>m.student_id===studentRecord?.id));
      const peers=(group?.activity_group_members||[]).filter(m=>m.student_id!==studentRecord?.id);
      const done=peers.filter(m=>submitted.some(e=>e.activity_id===a.id&&e.evaluated_student_id===m.student_id)).length;
      return <article className="sa-card" key={a.id}><div className="sa-card-top"><span>{a.activity_type==="group"?"GROUP ACTIVITY":"INDIVIDUAL ACTIVITY"}</span><small>Group {group?.group_no||"—"}</small></div><h2>{a.title}</h2><p>{a.description||"No additional instructions."}</p><div className="sa-meta"><span>{a.teaching_subjects?.subject_code} · {a.teaching_subjects?.subject_title}</span><span>{a.school_year} · {a.semester}</span><span>{(a.activity_rubric_criteria||[]).length} criteria</span></div><div className="sa-card-bottom"><span>{done} of {peers.length} groupmates evaluated</span><button className="sa-primary" onClick={()=>openActivity(a)}>Open activity</button></div></article>;
    }):<div className="sa-empty">No published activities have been assigned to your groups yet.</div>}</div>:<section className="sa-detail"><button className="sa-back" onClick={()=>{setSelected(null);setTarget(null);setError("");setNotice("");}}>← All activities</button><div className="sa-detail-heading"><div><span>{selected.teaching_subjects?.subject_code} · {selected.school_year} · {selected.semester}</span><h2>{selected.title}</h2><p>{selected.description}</p></div><div className="sa-group-pill">Group {selected.activity_groups.find(g=>g.activity_group_members.some(m=>m.student_id===studentRecord?.id))?.group_no}</div></div>
      {!target?<><h3>Evaluate your groupmates</h3><p className="sa-muted">Select a group member to score each criterion. You cannot evaluate yourself.</p><div className="sa-peer-list">{members.map(peer=>{const done=submitted.some(e=>e.activity_id===selected.id&&e.evaluated_student_id===peer.id);return <article key={peer.id}><div><strong>{nameOf(peer)}</strong><small>{peer.studentid}</small></div><span className={done?"sa-done":"sa-pending"}>{done?"Submitted":"Not evaluated"}</span><button className="sa-outline" onClick={()=>openPeer(peer)}>{done?"Update evaluation":"Grade member"}</button></article>;})}{!members.length&&<p className="sa-empty">There are no other students assigned to your group yet.</p>}</div>
      <div className="sa-results"><h3>Your peer-evaluation averages</h3><p className="sa-muted">Scores below are averages of the evaluations submitted by your groupmates.</p>{myTotals.map(r=><div className="sa-result-row" key={r.criterion}><span>{r.criterion}</span><strong>{r.average===null?"Awaiting evaluations":r.average.toFixed(2)}</strong><small>{r.count} received</small></div>)}{myTotals.length>0&&myTotals.every(x=>x.average!==null)&&<div className="sa-total"><span>Average total</span><strong>{myTotals.reduce((s,x)=>s+x.average,0).toFixed(2)}</strong></div>}</div></>:<div className="sa-rater"><button className="sa-back" onClick={()=>setTarget(null)}>← Back to group</button><h3>Evaluate {nameOf(target)}</h3><p className="sa-muted">Select one performance level for each criterion. Your selected level determines the score.</p>{(selected.activity_rubric_criteria||[]).sort((a,b)=>a.sort_order-b.sort_order).map((c,i)=><article className="sa-criterion" key={c.id}><h4>{i+1}. {c.title}</h4>{c.description&&<p>{c.description}</p>}<div className="sa-level-options">{(c.activity_rubric_levels||[]).sort((a,b)=>b.points-a.points).map(l=><label className={levels[c.id]===l.id?"selected":""} key={l.id}><input type="radio" name={c.id} checked={levels[c.id]===l.id} onChange={()=>setLevels(v=>({...v,[c.id]:l.id}))}/><span><strong>{l.label} · {Number(l.points)} pts</strong><small>{l.description}</small></span></label>)}</div></article>)}<div className="sa-submit-bar"><strong>Selected score: {(selected.activity_rubric_criteria||[]).reduce((s,c)=>s+Number(c.activity_rubric_levels.find(l=>l.id===levels[c.id])?.points||0),0)} / {(selected.activity_rubric_criteria||[]).reduce((s,c)=>s+Math.max(0,...c.activity_rubric_levels.map(l=>Number(l.points))),0)}</strong><button className="sa-primary" onClick={submit} disabled={saving}>{saving?"Submitting…":"Submit peer evaluation"}</button></div></div>}
    </section>}
  </section>;
}
