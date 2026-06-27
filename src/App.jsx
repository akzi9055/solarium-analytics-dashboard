import { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import "./App.css";

const BASE_ID = "appWkwDXrGQdoLIqe";
const TABLE_ID = "tbl48Lc3uhiIwiben";
const TOKEN = import.meta.env.VITE_AIRTABLE_TOKEN;

const NAVY = "#002649";
const SKY = "#AAC3DB";
const PEACH = "#FFD0AA";
const MUTED = "#6B8AA8";
const LIGHT = "#F5F8FB";

const STATUS_COLORS = {
  "New": "#AAC3DB",
  "Assigned": "#7BAFD4",
  "In Progress": "#FFD0AA",
  "Done": "#5BAD8F",
  "Overdue": "#E07070",
};

const PALETTE = ["#002649","#AAC3DB","#FFD0AA","#5BAD8F","#7BAFD4","#E07070","#A0B8D0","#F0C060","#70B090","#9080C0","#8090C0","#60A8C0"];

function StatCard({ label, value, accent, sub }) {
  return (
    <div className="stat-card" style={{ borderTopColor: accent }}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: "#fff", border: "1px solid #e0e8f0", borderRadius: 8, padding: "8px 14px", fontSize: 13 }}>
        <p style={{ margin: 0, fontWeight: 600, color: NAVY }}>{label}</p>
        <p style={{ margin: "2px 0 0", color: MUTED }}>{payload[0].value} tasks</p>
      </div>
    );
  }
  return null;
};

export default function App() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  async function fetchAll() {
    setLoading(true);
    setError(null);
    let all = [], offset = null;
    try {
      do {
        let url = `https://api.airtable.com/v0/${BASE_ID}/${TABLE_ID}?pageSize=100`;
        if (offset) url += `&offset=${offset}`;
        const res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
        if (!res.ok) throw new Error(`API error ${res.status}`);
        const data = await res.json();
        all = all.concat(data.records || []);
        offset = data.offset || null;
      } while (offset);
      setRecords(all.filter(r => !r.fields["Is Recurring Template"]));
      setLastUpdated(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchAll(); }, []);

  const today = new Date(); today.setHours(0,0,0,0);
  const statusCounts = {}, catCounts = {}, teamCounts = {}, buCounts = {};
  let newC=0, inpC=0, doneC=0, assignedC=0, overdueC=0;

  records.forEach(r => {
    const f = r.fields;
    const status = f["Status"] || "Unknown";
    statusCounts[status] = (statusCounts[status]||0)+1;
    if (status==="New") newC++;
    else if (status==="In Progress") inpC++;
    else if (status==="Done") doneC++;
    else if (status==="Assigned") assignedC++;
    if (f["Deadline"] && status!=="Done" && new Date(f["Deadline"]) < today) overdueC++;
    const cat = f["Task Head"] || "Other";
    catCounts[cat] = (catCounts[cat]||0)+1;
    const name = f["Assignee"]?.name?.split(" ")[0] || "Unassigned";
    teamCounts[name] = (teamCounts[name]||0)+1;
    const bu = f["Business Unit"] || "Unknown";
    buCounts[bu] = (buCounts[bu]||0)+1;
  });

  const statusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
  const catData = Object.entries(catCounts).sort((a,b)=>b[1]-a[1]).map(([name, value]) => ({ name, value }));
  const teamData = Object.entries(teamCounts).sort((a,b)=>b[1]-a[1]).map(([name, value]) => ({ name, value }));
  const buData = Object.entries(buCounts).sort((a,b)=>b[1]-a[1]).map(([name, value]) => ({ name, value }));
  const recent = [...records].sort((a,b)=>new Date(b.createdTime)-new Date(a.createdTime)).slice(0,6);

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner"></div>
      <p>Loading dashboard...</p>
    </div>
  );

  if (error) return (
    <div className="error-screen">
      <div className="error-box">
        <h2>Data load nahi hua</h2>
        <p>{error}</p>
        <button onClick={fetchAll}>Retry</button>
      </div>
    </div>
  );

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dash-header">
        <div>
          <span className="dash-eyebrow">Solarium Green Energy</span>
          <h1 className="dash-title">Marketing Desk Analytics</h1>
        </div>
        <div className="dash-header-right">
          {lastUpdated && <span className="dash-updated">Updated: {lastUpdated.toLocaleTimeString("en-IN", {hour:"2-digit",minute:"2-digit"})}</span>}
          <button className="refresh-btn" onClick={fetchAll}>↻ Refresh</button>
        </div>
      </header>

      <main className="dash-main">
        {/* Stat Cards */}
        <section className="stats-row">
          <StatCard label="Total Requests" value={records.length} accent={NAVY} />
          <StatCard label="New" value={newC} accent={SKY} />
          <StatCard label="In Progress" value={inpC} accent={PEACH} />
          <StatCard label="Assigned" value={assignedC} accent="#7BAFD4" />
          <StatCard label="Done" value={doneC} accent="#5BAD8F" />
          <StatCard label="Overdue" value={overdueC} accent="#E07070" sub="deadline crossed" />
        </section>

        {/* Row 1 */}
        <section className="charts-row">
          <div className="chart-box">
            <h2 className="chart-title">Status Distribution</h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} innerRadius={40}>
                  {statusData.map((e) => <Cell key={e.name} fill={STATUS_COLORS[e.name]||"#ccc"} />)}
                </Pie>
                <Tooltip formatter={(v,n)=>[`${v} tasks`, n]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="legend-row">
              {statusData.map(e => (
                <span key={e.name} className="legend-item">
                  <span className="legend-dot" style={{background: STATUS_COLORS[e.name]||"#ccc"}}></span>
                  {e.name} ({e.value})
                </span>
              ))}
            </div>
          </div>

          <div className="chart-box chart-box--wide">
            <h2 className="chart-title">Team Workload</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={teamData} margin={{left:-10, right:10}}>
                <XAxis dataKey="name" tick={{fontSize:12, fill:MUTED}} />
                <YAxis tick={{fontSize:11, fill:MUTED}} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill={NAVY} radius={[6,6,0,0]} name="Tasks" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Row 2 */}
        <section className="charts-row">
          <div className="chart-box chart-box--wide">
            <h2 className="chart-title">Requests by Category</h2>
            <ResponsiveContainer width="100%" height={Math.max(catData.length*36+40, 200)}>
              <BarChart data={catData} layout="vertical" margin={{left:10, right:30}}>
                <XAxis type="number" tick={{fontSize:11, fill:MUTED}} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{fontSize:11, fill:NAVY}} width={130} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[0,6,6,0]} name="Requests">
                  {catData.map((_,i) => <Cell key={i} fill={PALETTE[i%PALETTE.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-box">
            <h2 className="chart-title">Business Unit Split</h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={buData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={85} innerRadius={40}>
                  {buData.map((_,i) => <Cell key={i} fill={PALETTE[i%PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={(v,n)=>[`${v} tasks`, n]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="legend-row">
              {buData.map((e,i) => (
                <span key={e.name} className="legend-item">
                  <span className="legend-dot" style={{background:PALETTE[i%PALETTE.length]}}></span>
                  {e.name} ({e.value})
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Table */}
        <section className="chart-box table-box">
          <h2 className="chart-title">Recent Requests</h2>
          {recent.length === 0 ? (
            <p style={{textAlign:"center", color:MUTED, padding:"32px 0"}}>Koi records nahi</p>
          ) : (
            <div className="table-wrapper">
              <table className="req-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Deadline</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r,i) => {
                    const f = r.fields;
                    const status = f["Status"]||"—";
                    const sc = STATUS_COLORS[status]||"#ddd";
                    const dl = f["Deadline"] ? new Date(f["Deadline"]).toLocaleDateString("en-IN",{day:"numeric",month:"short"}) : "—";
                    const isOD = f["Deadline"] && status!=="Done" && new Date(f["Deadline"])<today;
                    const title = f["Task Title"]||(f["Details"]||"").slice(0,40)||"—";
                    return (
                      <tr key={r.id} className={i%2===0?"row-even":"row-odd"}>
                        <td className="td-id">{f["Request ID"]||"—"}</td>
                        <td className="td-title" title={title}>{title}</td>
                        <td className="td-muted">{f["Task Head"]||"—"}</td>
                        <td>
                          <span className="status-badge" style={{background:sc+"22", color:sc==="#AAC3DB"?NAVY:sc}}>{status}</span>
                        </td>
                        <td className={isOD?"td-overdue":"td-muted"}>{dl}{isOD?" ⚠":""}</td>
                        <td className="td-muted">{f["Assignee"]?.name?.split(" ")[0]||"Unassigned"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
