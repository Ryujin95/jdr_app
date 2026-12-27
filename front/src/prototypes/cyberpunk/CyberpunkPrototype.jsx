import { useState } from "react";
import "./cyberpunk.css";

const people = {
  ryder: { name: "Ryder", tone: "cyan", avatar: "ryder" },
  nyx: { name: "Nyx", tone: "pink", avatar: "nyx" },
  vector: { name: "Vector", tone: "cyan", avatar: "vector" },
  max: { name: "Max (MJ)", tone: "amber", avatar: "max" },
};

const initialMessages = [
  { id: 1, person: "ryder", time: "20:14", text: "J’ai repéré un convoi sur le port.\nOn confirme le plan pour cette nuit ?", image: true, likes: 3, replies: 2 },
  { id: 2, person: "nyx", time: "20:27", text: "Le matos est prêt. Il me faut juste une diversion\nsur le quai est, 5 minutes, pas plus.", likes: 2 },
  { id: 3, person: "vector", time: "20:41", text: "Je peux brouiller leurs caméras.\nOn y va à 22 h. 🔥", likes: 4 },
  { id: 4, person: "max", time: "21:03", text: "Plan validé : infiltration à 22 h.\nPréparez vos jets et vos contacts. Une fois sur place, on jouera en temps réel.", pinned: true },
];

const sections = [
  { id: "wall", name: "Communication", icon: "chat" },
  { id: "characters", name: "Personnages", icon: "people" },
  { id: "map", name: "Carte", icon: "map" },
  { id: "settings", name: "Paramètres", icon: "gear" },
];

const glyphs = {
  chat: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 5h4m3 0h2m-9 4h2m3 0h4",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-4-12a4 4 0 0 1 0 8M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  map: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15",
  gear: "M10 3h4l.6 3 2 .9 2.6-1.6 2 3.5-2.2 2v2.4l2.2 2-2 3.5-2.6-1.6-2 .9L14 21h-4l-.6-3-2-.9-2.6 1.6-2-3.5 2.2-2v-2.4l-2.2-2 2-3.5 2.6 1.6 2-.9L10 3Zm2 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  die: "m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M3 7l9 5v10M8 8h.01M16 15h.01M7 14h.01",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0",
  chevron: "m5 9 7 7 7-7",
  calendar: "M4 5h16v16H4zm4-3v6m8-6v6M4 10h16",
  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 5v5l4 2",
  target: "M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8",
  list: "M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1",
  lock: "M5 10h14v11H5zm3 0V6a4 4 0 0 1 8 0v4",
  like: "M7 10v10H3V10zm0 8 3 2h7a2 2 0 0 0 2-1.6l2-7A2 2 0 0 0 19 9h-5V5c0-2-2-3-3-1l-4 6",
  pin: "m9 3 9 5-3 2-2 4v4l-9-5 4-2 2-4-1-4Zm-1 12-4 7",
  clip: "m8 12 6-6a3 3 0 1 1 4 4l-8 8a5 5 0 1 1-7-7l9-9m-5 13 8-8",
  smile: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM8 9h.01M16 9h.01m-8 6a5 5 0 0 0 8 0",
  send: "m3 3 19 9-19 9 4-9-4-9Zm4 9h15",
  wolf: "m3 3 5 4 4-2 4 2 5-4-1 9-4 5-4 5-4-5-4-5-1-9Zm4 9 3 2m7-2-3 2m-4 3 2 1 2-1",
};

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={glyphs[name]} /></svg>;
}

function Avatar({ person }) {
  return <span aria-hidden="true" className={`cp-avatar cp-avatar--${person.avatar} cp-tone--${person.tone}`}>{person.name[0]}</span>;
}

function CampaignBanner() {
  return (
    <header className="cp-banner">
      <div className="cp-campaign-mark"><div><span>Campagne</span><strong>Cyberpunk 2077</strong></div></div>
      <div className="cp-brand"><span>StoryForge</span><small>Plateforme de jeu de rôle</small></div>
      <div className="cp-session">
        <span className="cp-session-icon cp-session-die" title="Dés · aperçu visuel"><Icon name="die" /></span>
        <span className="cp-session-icon cp-session-bell" title="Notifications · aperçu visuel"><Icon name="bell" /></span>
        <span className="cp-session-icon cp-session-team" title="Groupe · aperçu visuel"><Icon name="people" /></span>
        <div className="cp-profile"><Avatar person={people.max} /><div><strong>Max</strong><small>MJ</small></div><Icon name="chevron" /></div>
      </div>
    </header>
  );
}

function CampaignJournal() {
  return (
    <aside className="cp-journal" aria-label="Journal de campagne">
      <div className="cp-rings" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} />)}</div>
      <div className="cp-paper">
        <div className="cp-journal-title"><div className="cp-wolf"><Icon name="wolf" /></div><h2>Journal<br />de campagne</h2></div>
        <p className="cp-season">Saison 1</p>
        <dl className="cp-journal-meta">
          <div><Icon name="calendar" /><dt>Épisode</dt><dd>03</dd></div>
          <div><Icon name="clock" /><dt>Durée estimée :</dt><dd>~ 10 h</dd></div>
          <div><Icon name="people" /><dt>Participants :</dt><dd>5</dd></div>
          <div><Icon name="target" /><dt>Thème :</dt><dd>Cyberpunk</dd></div>
        </dl>
        <div className="cp-synopsis"><h3>Synopsis</h3><p>Night City, 2077. Entre mégacorporations, hackers et gangs de rue, notre équipe tente de dévoiler ce qui se cache derrière le projet K-42.</p></div>
        <div className="cp-journal-photo cp-art cp-art--alley" role="img" aria-label="Un agent surplombe la ville sous les néons" />
      </div>
    </aside>
  );
}

function CampaignNavigation({ active, onChange }) {
  return (
    <nav className="cp-navigation" aria-label="Navigation de campagne">
      {sections.filter(({ id }) => id !== active).map((section) => (
        <button className={`cp-nav-tile cp-nav-tile--${section.id}`} onClick={() => onChange(section.id)} key={section.id} type="button">
          <span className={`cp-nav-art cp-art cp-art--${section.id}`} aria-hidden="true" />
          <span className="cp-nav-caption"><span className="cp-nav-icon"><Icon name={section.icon} /></span>{section.name}</span>
        </button>
      ))}
    </nav>
  );
}

function ChatMessage({ message, liked, onReact }) {
  const person = people[message.person];
  return (
    <li className={`cp-message cp-tone--${person.tone}${message.pinned ? " cp-message--pinned" : ""}`}>
      <Avatar person={person} />
      <article className={`cp-message-card${message.image ? " cp-message-card--image" : ""}`}>
        <div className="cp-message-body">
          <div className="cp-message-meta"><strong>{person.name}</strong><time>{message.time === "À l’instant" ? message.time : `Aujourd’hui à ${message.time}`}</time></div>
          <p>{message.text}</p>
          {message.likes !== undefined && <div className="cp-reactions">
            <button type="button" aria-label={`Aimer le message de ${person.name}`} aria-pressed={liked} onClick={onReact}><Icon name="like" />{message.likes + Number(liked)}</button>
            {message.replies && <span aria-label={`${message.replies} réponses`}><Icon name="chat" />{message.replies}</span>}
          </div>}
        </div>
        {message.image && <div className="cp-message-photo cp-art cp-art--port" role="img" aria-label="Le port industriel et son convoi de nuit" />}
        {message.pinned && <span className="cp-pinned" title="Message épinglé"><Icon name="pin" /></span>}
      </article>
    </li>
  );
}

function CampaignWall() {
  const [tab, setTab] = useState("messages");
  const [messages, setMessages] = useState(initialMessages);
  const [reactions, setReactions] = useState({});
  const [draft, setDraft] = useState("");

  function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => [...current, { id: current.length + 1, person: "max", time: "À l’instant", text }]);
    setDraft("");
  }

  return <>
    <div className="cp-panel-header">
      <div className="cp-panel-title"><Icon name="chat" /><div><h1>Communication</h1><p>Mur de campagne</p></div></div>
      <div className="cp-wall-switch" role="group" aria-label="Communication">
        <button type="button" aria-pressed={tab === "messages"} onClick={() => setTab("messages")}><Icon name="list" /> Mur</button>
        <button type="button" aria-pressed={tab === "notes"} onClick={() => setTab("notes")}><Icon name="lock" /> Notes MJ</button>
      </div>
    </div>
    {tab === "messages" ? <>
      <ol className="cp-messages" aria-label="Messages fictifs" aria-live="polite">
        {messages.map((message) => <ChatMessage key={message.id} message={message} liked={Boolean(reactions[message.id])} onReact={() => setReactions((current) => ({ ...current, [message.id]: !current[message.id] }))} />)}
      </ol>
      <form className="cp-compose" onSubmit={sendMessage}>
        <div className="cp-input-wrap"><span className="cp-clip" title="Pièces jointes · aperçu visuel"><Icon name="clip" /></span>
          <input aria-label="Message du mur" placeholder="Écrire un message sur le mur de campagne…" value={draft} maxLength={500} onChange={(event) => setDraft(event.target.value)} />
          <button type="button" aria-label="Ajouter un sourire" disabled={draft.length > 497} onClick={() => setDraft((current) => current + " 🙂")}><Icon name="smile" /></button>
        </div>
        <button type="submit" className="cp-send" aria-label="Envoyer le message" disabled={!draft.trim()}><Icon name="send" /></button>
      </form>
    </> : <div className="cp-side-view"><h2>Notes du MJ</h2><p>À 22 h, l’équipe se retrouve au quai est. Préparer les contacts et les jets d’infiltration.</p><p>Note fictive réservée à cette maquette.</p></div>}
  </>;
}

function SectionPreview({ section }) {
  return <>
    <div className="cp-panel-header"><div className="cp-panel-title"><Icon name={section.icon} /><div><h1>{section.name}</h1><p>Campagne Cyberpunk 2077</p></div></div></div>
    <div className={`cp-side-view cp-side-view--${section.id}`}>
      {section.id === "characters" && <ul className="cp-roster">{Object.values(people).map((person) => <li key={person.avatar}><Avatar person={person} /><span>{person.name}</span></li>)}</ul>}
      {section.id === "map" && <><div className="cp-map-preview cp-art cp-art--map" role="img" aria-label="Plan fictif de Night City sous forme d’hologramme" /><p>Quai est · Night City</p></>}
      {section.id === "settings" && <><h2>Paramètres de campagne</h2><p>Les actions de gestion seront intégrées dans un prochain lot.</p></>}
    </div>
  </>;
}

export default function CyberpunkPrototype() {
  const [active, setActive] = useState("wall");
  const section = sections.find(({ id }) => id === active);

  return (
    <div className="cp-stage">
      <CampaignBanner />
      <main className="cp-scene">
        <CampaignJournal />
        <section className="cp-terminal" aria-label={section.name}>
          <div hidden={active !== "wall"} className="cp-wall"><CampaignWall /></div>
          {active !== "wall" && <SectionPreview section={section} />}
        </section>
        <CampaignNavigation active={active} onChange={setActive} />
      </main>
    </div>
  );
}
