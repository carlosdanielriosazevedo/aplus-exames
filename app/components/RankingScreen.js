"use client";
import {useState} from "react";
import {Apronso,Shell,StudentNav,StudentTop} from "./chrome";
import {AVAILABLE_SUBJECT_IDS,SECONDARY_EXAM_SUBJECTS} from "../data/subjects";
import {
  competitionSummary,latestCompetitiveActivity,demoLeaderboard,leaderboardAroundUser,leagueProjection,
  updateCompetitionProfile,scopeAvailability,PORTUGAL_REGIONS,DIVISIONS,PROMOTION_COUNT,DEMOTION_COUNT,
  SCHOOL_MIN_PARTICIPANTS,DISTRICT_MIN_PARTICIPANTS
} from "../lib/competition";
import {schoolsForRegion} from "../data/secondarySchools";

// O ranking ainda usa participantes simulados: não pedimos nickname, distrito,
// escola nem ano a alunos (muitos menores) enquanto não houver ranking real.
const RANKING_PROFILE_ENABLED=false;
// Enquanto não houver uma liga real, o ecrã mostra o XP do aluno e explica as
// ligas que vêm aí ("em breve"), sem participantes simulados. A liga de
// demonstração só aparece com NEXT_PUBLIC_APPROVA_RANKING=1 (testes/futuro).
export const LEAGUES_LIVE=process.env.NEXT_PUBLIC_APPROVA_RANKING==="1";

const DEFAULT_SUBJECT_ID="math-a";
const RANKING_SUBJECT_IDS=["math-a","portuguese","physics-chemistry-a"].filter(id=>AVAILABLE_SUBJECT_IDS.includes(id));
function subjectById(id){return SECONDARY_EXAM_SUBJECTS.find(subject=>subject.id===id)||SECONDARY_EXAM_SUBJECTS.find(subject=>subject.id===DEFAULT_SUBJECT_ID);}

// Uma competição por disciplina (decisão do product owner, 2026-12-13): o aluno vê a competição
// de uma disciplina de cada vez. O XP de disciplinas diferentes nunca se soma.
function rankingSubjectsFor(s){
  const selected=RANKING_SUBJECT_IDS.filter(id=>(s.selectedSubjectIds||[]).includes(id));
  const withActive=RANKING_SUBJECT_IDS.includes(s.activeSubjectId)&&!selected.includes(s.activeSubjectId)?[...selected,s.activeSubjectId]:selected;
  return withActive.length?RANKING_SUBJECT_IDS.filter(id=>withActive.includes(id)):RANKING_SUBJECT_IDS;
}

export default function Ranking({s,setS,go}){
  const rankingSubjects=rankingSubjectsFor(s);
  const [subjectId,setSubjectId]=useState(rankingSubjects.includes(s.activeSubjectId)?s.activeSubjectId:rankingSubjects[0]);
  const [scope,setScope]=useState("league");
  const summary=competitionSummary(s,Date.now(),{subjectId});
  const projection=leagueProjection(s,Date.now(),subjectId);
  const profile=summary.profile||{};
  const subjectMeta=subjectById(subjectId);
  const subjectLabel=subjectMeta?.shortName||subjectMeta?.name||"";
  const [nickname,setNickname]=useState(profile.nickname||"");
  const [region,setRegion]=useState(profile.region||"");
  const initialSchool=schoolsForRegion(profile.region||"").find(row=>row.id===profile.schoolId||row.name===profile.school);
  const [schoolId,setSchoolId]=useState(profile.schoolId||initialSchool?.id||"");
  const [schoolYear,setSchoolYear]=useState(s.profile?.schoolYear||"");
  const [municipality,setMunicipality]=useState(initialSchool?.municipality||"");
  const regionSchoolOptions=schoolsForRegion(region);
  const municipalityOptions=[...new Set(regionSchoolOptions.map(row=>row.municipality))].sort((a,b)=>a.localeCompare(b,"pt"));
  const schoolOptions=municipality?regionSchoolOptions.filter(row=>row.municipality===municipality):[];
  const selectedSchool=schoolOptions.find(row=>row.id===schoolId)||null;
  const [districtOptIn,setDistrictOptIn]=useState(!!profile.districtOptIn);
  const [schoolOptIn,setSchoolOptIn]=useState(!!profile.schoolOptIn);
  const availability=scopeAvailability(s,scope);
  const allRows=availability.available?demoLeaderboard(s,{scope,subjectId}):[];
  const rows=scope==="league"?allRows:leaderboardAroundUser(allRows,3);
  const self=allRows.find(x=>x.self);
  const latest=latestCompetitiveActivity(s,Date.now(),subjectId);
  const latestGain=latest?.rankedXp>0?latest:null;
  const divisionMode=scope==="league";

  const scopeLabel={
    league:`Divisão ${summary.division.label}`,
    general:"Geral",
    year:s.profile?.schoolYear||"Meu ano",
    district:profile.region||"Distrito/Região",
    school:profile.school||"Escola"
  }[scope];

  function saveProfile(){
    setS(prev=>updateCompetitionProfile({
      ...prev,
      profile:{...prev.profile,schoolYear:schoolYear||prev.profile?.schoolYear||null}
    },{
      nickname,
      region:region||null,
      school:selectedSchool?.name||null,
      schoolId:selectedSchool?.id||null,
      districtOptIn,
      schoolOptIn:Boolean(selectedSchool&&schoolOptIn)
    }));
  }

  return <Shell className="rankingDesktopShell"><StudentTop s={s} go={go}/>
    <div className="rankingHero">
      <div className="sectionIntro"><div className="rankingTitle"><p className="eyebrow">🏆 COMPETIÇÃO SEMANAL</p><h1>Treina. Ganha XP. Sobe.</h1><Apronso className="rankingHeadingApronso" pose="celebrate" alt=""/></div>
        <p className="muted">O ranking compara <b>atividade de estudo</b>, nunca Domínio, Certeza, Índice de Preparação ou notas.</p></div>
      {LEAGUES_LIVE
        ?<div className="divisionBadge" aria-label={`Divisão e XP desta semana em ${subjectLabel}`}><span aria-hidden="true">{summary.division.icon}</span><b>{summary.division.label}</b><small>{summary.weekXp} XP esta semana · {subjectLabel}</small></div>
        :<div className="divisionBadge" aria-label={`XP desta semana em ${subjectLabel}`}><span aria-hidden="true">⚡</span><b>{summary.weekXp} XP</b><small>esta semana · {subjectLabel}</small></div>}
    </div>

    {rankingSubjects.length>1&&<section aria-label="Escolher a competição da disciplina">
      <small className="eyebrow">DISCIPLINA</small>
      <label className="rankingSubjectSelectLabel" htmlFor="rankingSubjectFilter">Escolher disciplina</label>
      <select id="rankingSubjectFilter" className="rankingSubjectSelect" value={subjectId} onChange={event=>setSubjectId(event.target.value)}>
        {rankingSubjects.map(id=>{const subject=subjectById(id);return <option key={id} value={id}>{subject.name}</option>})}
      </select>
      <p className="muted">Cada disciplina tem a sua competição. O XP de uma disciplina não se soma ao das outras.</p>
    </section>}

    {!LEAGUES_LIVE&&<section className="leaguesComingSoon" aria-label="Ligas semanais em breve">
      <small className="eyebrow">EM BREVE</small>
      <h3>Ligas semanais</h3>
      <p>Vais competir num grupo de até 20 alunos reais. No fim de cada semana, os primeiros sobem de divisão e os últimos podem descer.</p>
      <ul>
        <li>Conta só o <b>esforço</b> (XP de estudo), nunca notas, Domínio ou erros.</li>
        <li>Cada disciplina terá a sua liga e a sua divisão, e toda a gente começa em Bronze em cada uma.</li>
        <li>Abrimos as ligas quando houver alunos suficientes para grupos reais — sem participantes inventados.</li>
      </ul>
      <button type="button" className="primary leaguesComingSoonAction" onClick={()=>go("home")}>Ganhar XP agora</button>
    </section>}

    {LEAGUES_LIVE&&<>
    <details className="demoRankingDisclosure"><summary>ⓘ Modo de demonstração · participantes simulados</summary><p>Os restantes participantes são simulados nesta fase e não representam outros alunos reais.</p></details>

    <div className="rankingTabs" aria-label="Âmbito do ranking">
      {[["league","Divisão"],["general","Geral"],["year","Ano"],["district","Distrito"],["school","Escola"]].map(([id,label])=>
        <button key={id} className={scope===id?"sel":""} onClick={()=>setScope(id)}>{label}</button>
      )}
    </div>

    {scope==="league"&&<section className="leagueStatus">
      <div><small>DIVISÃO ATUAL · {subjectLabel.toUpperCase()}</small><h3>{summary.division.icon} {summary.division.label}</h3><p>{projection?.message}</p></div>
      <div><b>#{projection?.position||"—"}</b><span>de 20</span></div>
      <footer><span>↑ Top {PROMOTION_COUNT} sobem</span><span>↓ Últimos {DEMOTION_COUNT} descem</span><span>Termina em ~{summary.daysRemaining} d</span></footer>
    </section>}

    {!availability.available?<div className="rankingLocked">
      <b>{scope==="district"?"Ranking de distrito/região indisponível":"Ranking de escola indisponível"}</b>
      <span>{availability.reason}</span>
      <small>{scope==="school"
        ?`No ranking real, só abriremos uma tabela de escola com pelo menos ${SCHOOL_MIN_PARTICIPANTS} participantes elegíveis, para reduzir risco de identificação.`
        :`No ranking real, o distrito/região terá um limiar mínimo de ${DISTRICT_MIN_PARTICIPANTS} participantes.`}</small>
    </div>:<section className="leaderboard">
      <div className="leaderboardHead"><div><small>RANKING SEMANAL · {scopeLabel?.toUpperCase()} · {subjectLabel.toUpperCase()}</small><h3>{scope==="league"?`A tua liga · ${subjectLabel}`:scopeLabel}</h3></div><span>{self?`Tu: #${self.position}`:"—"}</span></div>
      <div className="leaderboardRows">{rows.map(row=>{
        const promote=divisionMode&&row.position<=PROMOTION_COUNT;
        const demote=divisionMode&&row.position>allRows.length-DEMOTION_COUNT;
        return <div key={row.id} className={(row.self?"self ":"")+(promote?"promote ":demote?"demote ":"")}>
          <b className="rankPos">{row.position}</b>
          <span className="rankAvatar">{row.self?"🙂":row.position===1?"🥇":row.position===2?"🥈":row.position===3?"🥉":"●"}</span>
          <div><strong>{row.nickname}{row.self?" · TU":""}</strong><small>{row.demo?"participante simulado":"o teu perfil"}</small></div>
          <em>{row.xp} XP</em>
        </div>;
      })}</div>
      {scope!=="league"&&<small className="aroundYouNote">Em rankings grandes mostramos a tua posição e os participantes mais próximos.</small>}
    </section>}

    </>}

    <section className="xpRules">
      <div><small>{`XP COMPETITIVO · ${subjectLabel.toUpperCase()}`}</small><h3>{`O que conta em ${subjectLabel}.`}</h3></div>
      <div className="xpRuleGrid">
        <div><b>🎯 +50</b><span>Missão diária</span><small>A primeira Missão do dia desta disciplina.</small></div>
        <div><b>🧠 até +40</b><span>Treino Livre</span><small>Repetir sempre o mesmo foco reduz progressivamente o XP competitivo.</small></div>
        <div><b>📝 até +80</b><span>Mini-exame</span><small>XP pela atividade concluída, não pela nota.</small></div>
        <div><b>⏱️ até +120</b><span>Exame Completo</span><small>Depende da parte da prova respondida, nunca da nota. Uma recompensa por disciplina/dia.</small></div>
        <div><b>🧭 +30</b><span>1.º Diagnóstico</span><small>Bónus inicial: conta uma vez nesta disciplina.</small></div>
      </div>
      {latestGain&&<div className="lastRankXp"><b>Último ganho em {subjectLabel}: +{latestGain.rankedXp} XP</b><span>{latestGain.reason}</span></div>}
      <p className="muted">O <b>XP competitivo</b> de cada disciplina reinicia à segunda-feira, para que um aluno novo possa competir desde a primeira semana.</p>
    </section>

    <section className="divisionLadder">
      <small>DIVISÕES</small>
      <div>{DIVISIONS.map(d=><div key={d.id} className={LEAGUES_LIVE&&d.id===summary.division.id?"current":""}><span>{d.icon}</span><b>{d.label}</b></div>)}</div>
      <p>{LEAGUES_LIVE
        ?"Cada disciplina tem a sua liga, com um pequeno grupo de até 20 alunos. No fim da semana, os primeiros sobem e os últimos podem descer de divisão nessa disciplina."
        :"Sobes uma divisão de cada vez, de Bronze até Diamante, em cada disciplina. O XP de uma disciplina só conta na competição dessa disciplina."}</p>
    </section>

    {RANKING_PROFILE_ENABLED&&<section className="rankingProfile">
      <div><small>PERFIL PÚBLICO DO RANKING</small><h3>Nickname, nunca nota.</h3>
        <p>O ano já faz parte do teu perfil académico. Para entrares no ranking da escola, indica o ano, a escola e ativa a participação. O nome da escola serve apenas para agrupar resultados e nunca aparece publicamente.</p></div>
      <label>Nickname<input maxLength="24" value={nickname} onChange={e=>setNickname(e.target.value)} placeholder="Ex.: Sigma17"/></label>
      <label>Distrito/Região<select value={region} onChange={e=>{const next=e.target.value;setRegion(next);setMunicipality("");setSchoolId("")}}><option value="">Não indicar</option>{PORTUGAL_REGIONS.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
      <label>Ano para o ranking<select value={schoolYear} onChange={e=>setSchoolYear(e.target.value)}><option value="">Selecionar ano</option><option value="10.º">10.º ano</option><option value="11.º">11.º ano</option><option value="12.º">12.º ano</option><option value="Já terminei o secundário">Já terminei o secundário</option></select></label>
      <label>Município<select value={municipality} disabled={!region} onChange={e=>{setMunicipality(e.target.value);setSchoolId("")}}><option value="">{region?"Selecionar município":"Escolhe primeiro o distrito/região"}</option>{municipalityOptions.map(name=><option key={name} value={name}>{name}</option>)}</select></label>
      <label>Escola<select value={schoolId} disabled={!municipality} onChange={e=>setSchoolId(e.target.value)}><option value="">{municipality?"Não indicar":"Escolhe primeiro o município"}</option>{schoolOptions.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      <label className="rankConsent"><input type="checkbox" checked={districtOptIn} onChange={e=>setDistrictOptIn(e.target.checked)}/><span>Participar no ranking do meu distrito/região.</span></label>
      <label className="rankConsent"><input type="checkbox" checked={schoolOptIn} onChange={e=>setSchoolOptIn(e.target.checked)}/><span>Participar no ranking da minha escola.</span></label>
      <button className="primary" onClick={saveProfile}>Guardar perfil de ranking</button>
      <small className="privacyRankNote">Nunca entram no ranking: Domínio, Certeza, Índice de Preparação, nota objetivo, resultados de exame ou número de erros.</small>
    </section>}
    <StudentNav active="ranking" go={go}/>
  </Shell>;
}
