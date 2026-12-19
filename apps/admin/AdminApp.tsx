import { useEffect, useState } from "react";
import { Link, Route, Routes, useParams } from "react-router-dom";
import {
  ArrowUpRight,
  Building2,
  ChartColumn,
  Clock3,
  Download,
  FileText,
  Headphones,
  MapPin,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import {
  getStorageError,
  isEmergency,
  log,
  money,
  updateData,
  useData,
} from "../../packages/shared/store";
import type { Data, Ticket } from "../../packages/shared/store";
import {
  Back,
  Badge,
  Empty,
  Modal,
  Notice,
  PageTitle,
  QuickLink,
  SearchBox,
} from "../../packages/shared/ui";
import "./admin.css";

const actor = "Super admin (demo)";
const date = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
const age = (ticket: Ticket, now: number) =>
  (now - new Date(ticket.createdAt).getTime()) / 3600000;
const firstOverdue = (ticket: Ticket, now: number) =>
  ticket.status !== "closed" &&
  !ticket.messages.some((message) => message.from === "admin") &&
  age(ticket, now) > 24;
const resolutionOverdue = (ticket: Ticket, now: number) =>
  ticket.status !== "closed" && age(ticket, now) > 72;
function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Heading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <>
      <Back to="..">Dashboard</Back>
      <PageTitle
        eyebrow="SUPER ADMIN / DEMO WORKSPACE"
        title={title}
        description={description}
      />
    </>
  );
}
function Stats({ entries }: { entries: [string, string | number][] }) {
  return (
    <div className="grid-3 admin-stats">
      {entries.map(([label, value]) => (
        <div className="card stat" key={label}>
          <span className="muted">{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

function Dashboard() {
  const data = useData();
  const now = useNow();
  const open = data.tickets.filter((ticket) => ticket.status !== "closed");
  return (
    <div className="stack">
      <section className="admin-hero">
        <div>
          <div className="eyebrow">DAWAI DUKAN HELPER / SUPER ADMIN</div>
          <h1>
            A clearer view.
            <br />A better-connected community.
          </h1>
          <p>
            Keep shops moving, support people, and make every action
            accountable.
          </p>
          <Link className="btn" to="tickets">
            Open support desk <ArrowUpRight size={18} />
          </Link>
        </div>
        <ShieldCheck className="admin-hero-icon" aria-hidden="true" />
      </section>
      <div className="section-heading">
        <h2>Workspace overview</h2>
        <Badge>Browser demo</Badge>
      </div>
      <Stats
        entries={[
          ["Registered shops", data.shops.length],
          ["Open support tickets", open.length],
          ["Cities online", data.cities.filter((city) => city.online).length],
        ]}
      />
      <div className="grid-2">
        <section className="card stack">
          <div className="section-heading">
            <h2>
              <Clock3 size={20} /> Needs attention
            </h2>
          </div>
          <Link className="admin-list-row" to="tickets?filter=24">
            <span>
              First reply overdue{" "}
              <small className="muted">
                More than 24 hours, no admin reply
              </small>
            </span>
            <Badge tone="amber">
              {
                data.tickets.filter((ticket) => firstOverdue(ticket, now))
                  .length
              }
            </Badge>
          </Link>
          <Link className="admin-list-row" to="tickets?filter=72">
            <span>
              Resolution overdue{" "}
              <small className="muted">More than 72 hours, not closed</small>
            </span>
            <Badge tone="amber">
              {
                data.tickets.filter((ticket) => resolutionOverdue(ticket, now))
                  .length
              }
            </Badge>
          </Link>
          <Link className="admin-list-row" to="shops">
            <span>Subscriptions awaiting payment</span>
            <strong>
              {
                data.shops.filter((shop) =>
                  shop.subscription.toLowerCase().includes("due"),
                ).length
              }
            </strong>
          </Link>
        </section>
        <Activity data={data} />
      </div>
      <div className="section-heading">
        <h2>Your admin tools</h2>
        <span className="muted">One workspace. Clear responsibilities.</span>
      </div>
      <div className="grid-2">
        {[
          {
            to: "shops",
            icon: <Building2 />,
            title: "Shop directory",
            description: "Access controls and demo subscriptions",
          },
          {
            to: "tickets",
            icon: <Headphones />,
            title: "Support desk",
            description: "Shared conversations and overdue requests",
          },
          {
            to: "reports",
            icon: <ChartColumn />,
            title: "Reports",
            description: "Current sample totals and CSV exports",
          },
          {
            to: "cities",
            icon: <MapPin />,
            title: "City availability",
            description: "Manage the demo service footprint",
          },
          {
            to: "policies",
            icon: <FileText />,
            title: "Policy drafts",
            description: "Versioned text awaiting legal review",
          },
          {
            to: "rights",
            icon: <ShieldCheck />,
            title: "Data rights",
            description: "Track local requests transparently",
          },
          {
            to: "logs",
            icon: <ScrollText />,
            title: "Audit trail",
            description: "Read-only history of workspace actions",
          },
        ].map((item) => (
          <QuickLink key={item.to} {...item} />
        ))}
      </div>
      <Notice>
        Sample records in this browser only. No live service, real payment
        collection, or production access control.
      </Notice>
    </div>
  );
}

function Activity({ data }: { data: Data }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - 6 + index);
    const key = day.toLocaleDateString("en-CA");
    return {
      label: day.toLocaleDateString("en-IN", { weekday: "short" }),
      total: data.bills
        .filter(
          (bill) =>
            bill.status === "active" &&
            new Date(bill.date).toLocaleDateString("en-CA") === key,
        )
        .reduce((sum, bill) => sum + bill.total, 0),
    };
  });
  const max = Math.max(1, ...days.map((day) => day.total));
  return (
    <section className="card stack">
      <div className="section-heading">
        <h2>Sample billing activity</h2>
        <ChartColumn size={20} />
      </div>
      <p className="muted">
        Last 7 days, active bills only. Not platform revenue.
      </p>
      <div
        className="admin-chart"
        role="img"
        aria-label={days
          .map((day) => `${day.label}: ${money(day.total)}`)
          .join(", ")}
      >
        {days.map((day, i) => (
          <div className="admin-chart-column" key={i}>
            <span className="admin-chart-value">{money(day.total)}</span>
            <div className="admin-chart-track">
              <div style={{ height: `${(day.total / max) * 100}%` }} />
            </div>
            <small>{day.label}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function Shops() {
  const data = useData();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const shops = data.shops.filter(
    (shop) =>
      `${shop.name} ${shop.city} ${shop.id}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "all" ||
        (filter === "open"
          ? shop.open
          : shop.subscription.toLowerCase().includes("due"))),
  );
  return (
    <div className="stack">
      <Heading
        title="Shop directory"
        description="Public shop information first. Private details require a recorded access reason."
      />
      <div className="admin-filters">
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search shop name, ID or city"
        />
        <label className="field">
          Show
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All shops</option>
            <option value="open">Open now</option>
            <option value="due">Payment due</option>
          </select>
        </label>
      </div>
      <div className="grid-2">
        {shops.map((shop) => (
          <Link key={shop.id} to={shop.id} className="card admin-shop">
            <div className="section-heading">
              <span className="icon-tile">
                <Building2 />
              </span>
              <Badge tone={shop.open ? "green" : "amber"}>
                {shop.open ? "Open" : "Closed"}
              </Badge>
            </div>
            <h2>{shop.name}</h2>
            <p className="muted">
              {shop.city} / {shop.id}
            </p>
            <div className="section-heading">
              <Badge>{shop.subscription}</Badge>
              <ArrowUpRight size={20} />
            </div>
          </Link>
        ))}
      </div>
      {!shops.length && (
        <Empty title="No matching shops">
          Try another name or choose all shops.
        </Empty>
      )}
    </div>
  );
}

function ShopDetail() {
  const { id } = useParams();
  const data = useData();
  const shop = data.shops.find((item) => item.id === id);
  const [reason, setReason] = useState("");
  const [accessId, setAccessId] = useState("");
  const [reference, setReference] = useState("");
  const [checked, setChecked] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    setAccessId("");
    setReason("");
    setReference("");
    setChecked(false);
    setConfirm(false);
    setMessage("");
  }, [id]);
  if (!shop)
    return (
      <div className="stack">
        <Back to="..">Shops</Back>
        <Empty title="Shop not found">
          Return to the directory to select a shop.
        </Empty>
      </div>
    );
  const unlocked = accessId === shop.id;
  const validate = () => {
    const ref = reference.trim();
    if (!/^[A-Za-z0-9-]{6,40}$/.test(ref)) {
      setMessage(
        "Enter a 6-40 character reference using letters, numbers or hyphens.",
      );
      return;
    }
    if (!checked) {
      setMessage(
        "Confirm this is a simulated verification, not a real payment.",
      );
      return;
    }
    if (
      data.audit.some((entry) =>
        entry.action.includes(`UPI reference ${ref.toUpperCase()} `),
      )
    ) {
      setMessage(
        "This reference has already been recorded. Use a unique demo reference.",
      );
      return;
    }
    setMessage("");
    setConfirm(true);
  };
  return (
    <div className="stack">
      <Back to="..">Shops</Back>
      <PageTitle
        eyebrow={`SHOP / ${shop.id}`}
        title={shop.name}
        description={`${shop.city} / ${shop.hours}`}
      />
      <div className="row">
        <Badge>{shop.subscription}</Badge>
        <Badge tone={shop.open ? "green" : "amber"}>
          {shop.open ? "Open now" : "Closed now"}
        </Badge>
      </div>
      <section className="card stack">
        <h2>Private shop details</h2>
        {!unlocked ? (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!reason.trim()) {
                setMessage("Enter a nonempty access reason.");
                return;
              }
              updateData((d) =>
                log(
                  d,
                  `Private shop access: ${shop.id}. Reason: ${reason.trim()}`,
                  actor,
                ),
              );
              setAccessId(shop.id);
              setMessage("Access reason recorded in the audit trail.");
            }}
          >
            <Notice>
              Owner, phone and address are hidden until you record why you need
              access. This is a UI safeguard, not secure backend authorization.
            </Notice>
            <label className="field">
              Access reason
              <textarea
                required
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="For example: follow up on support request SUP-104"
              />
            </label>
            <button className="btn" type="submit">
              Record reason &amp; view details
            </button>
          </form>
        ) : (
          <>
            <dl className="admin-details">
              <dt>Owner</dt>
              <dd>{shop.owner}</dd>
              <dt>Phone</dt>
              <dd>{shop.phone}</dd>
              <dt>Address</dt>
              <dd>{shop.address}</dd>
              <dt>Last updated</dt>
              <dd>{date(shop.updatedAt)}</dd>
            </dl>
            <button className="btn secondary" onClick={() => setAccessId("")}>
              Hide private details
            </button>
          </>
        )}
      </section>
      <section className="card stack">
        <h2>Manual subscription confirmation</h2>
        <Notice>
          No real money is collected or verified. This records a demo UPI
          reference and changes this shop's subscription to Active (demo).
        </Notice>
        <label className="field">
          Demo UPI reference
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            maxLength={40}
            placeholder="DEMO-UPI-1001"
          />
        </label>
        <label className="admin-check">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
          />{" "}
          I understand this is a simulated manual confirmation.
        </label>
        <button className="btn" onClick={validate}>
          Review confirmation
        </button>
      </section>
      {message && <Notice>{message}</Notice>}
      {confirm && (
        <Modal
          title="Confirm demo subscription?"
          onClose={() => setConfirm(false)}
        >
          <div className="stack">
            <p>
              Set {shop.name} to Active (demo) with reference{" "}
              <strong>{reference.trim().toUpperCase()}</strong>? No payment will
              be processed.
            </p>
            <button
              className="btn"
              onClick={() => {
                const ref = reference.trim().toUpperCase();
                let duplicate = false;
                updateData((d) => {
                  if (
                    d.audit.some((entry) =>
                      entry.action.includes(`UPI reference ${ref} `),
                    )
                  ) {
                    duplicate = true;
                    return;
                  }
                  const target = d.shops.find((item) => item.id === id);
                  if (target) {
                    target.subscription = "Active (demo)";
                    target.updatedAt = new Date().toISOString();
                    log(
                      d,
                      `Demo subscription confirmed for ${target.id}; UPI reference ${ref} (not real money)`,
                      actor,
                    );
                  }
                });
                setConfirm(false);
                setMessage(
                  duplicate
                    ? "Reference already recorded. Choose a unique reference."
                    : "Demo subscription updated and reference recorded.",
                );
                if (!duplicate) {
                  setReference("");
                  setChecked(false);
                }
              }}
            >
              Confirm demo update
            </button>
            <button className="btn secondary" onClick={() => setConfirm(false)}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Tickets() {
  const data = useData();
  const now = useNow();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(
    () => new URLSearchParams(window.location.search).get("filter") || "all",
  );
  const [selected, setSelected] = useState("");
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState<Ticket["status"]>("answered");
  const [message, setMessage] = useState("");
  const ticket = data.tickets.find((item) => item.id === selected);
  const filtered = data.tickets.filter(
    (item) =>
      `${item.id} ${item.subject}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "all" ||
        (filter === "24"
          ? firstOverdue(item, now)
          : filter === "72"
            ? resolutionOverdue(item, now)
            : filter === "emergency"
              ? isEmergency(
                  [item.subject, ...item.messages.map((m) => m.text)].join(" "),
                )
              : item.status === filter)),
  );
  return (
    <div className="stack">
      <Heading
        title="Support desk"
        description="Shared customer and shop conversations. Targets: first reply within 24 hours; resolution within 72 hours."
      />
      <div className="admin-filters">
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search ticket ID or subject"
        />
        <label className="field">
          Filter
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {[
              ["all", "All tickets"],
              ["new", "New"],
              ["seen", "Seen"],
              ["answered", "Answered"],
              ["closed", "Closed"],
              ["24", "First reply overdue >24h"],
              ["72", "Resolution overdue >72h"],
              ["emergency", "Emergency keywords"],
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="stack">
        {filtered.map((item) => (
          <button
            className="card admin-ticket"
            key={item.id}
            onClick={() => {
              setSelected(item.id);
              setReply("");
              setStatus(item.status === "closed" ? "closed" : "answered");
              setMessage("");
            }}
          >
            <div className="section-heading">
              <span className="eyebrow">
                {item.id} / {item.role}
              </span>
              <Badge>{item.status}</Badge>
            </div>
            <h2>{item.subject}</h2>
            <p className="muted">
              Opened {date(item.createdAt)} /{" "}
              {Math.max(0, Math.floor(age(item, now)))}h ago
            </p>
            <div className="row">
              {firstOverdue(item, now) && (
                <Badge tone="amber">Reply overdue &gt;24h</Badge>
              )}
              {resolutionOverdue(item, now) && (
                <Badge tone="red">Resolution overdue &gt;72h</Badge>
              )}
            </div>
          </button>
        ))}
      </div>
      {!filtered.length && (
        <Empty title="No matching tickets">
          Choose another filter or clear your search.
        </Empty>
      )}
      {ticket && (
        <Modal
          title={`${ticket.id} / ${ticket.subject}`}
          onClose={() => setSelected("")}
        >
          <div className="stack">
            {isEmergency(
              [ticket.subject, ...ticket.messages.map((m) => m.text)].join(" "),
            ) && (
              <Notice tone="danger">
                Emergency language detected. This desk is not emergency care.
                For emergencies call 108 or 112; do not provide medical advice.
              </Notice>
            )}
            <div className="admin-messages">
              {ticket.messages.map((entry, index) => (
                <article
                  className={`admin-message ${entry.from === "admin" ? "admin-response" : ""}`}
                  key={index}
                >
                  <div className="section-heading">
                    <strong>{entry.from}</strong>
                    <small className="muted">{date(entry.at)}</small>
                  </div>
                  <p>{entry.text}</p>
                </article>
              ))}
            </div>
          <form
            className="stack"
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                if (!reply.trim()) {
                  setMessage("Write a nonempty support reply before saving.");
                  return;
                }
                if (isEmergency(reply)) {
                  setMessage(
                    "Reply blocked by the emergency keyword filter. Do not provide medical advice. For emergencies, call 108 or 112.",
                  );
                  return;
                }
                updateData((d) => {
                  const target = d.tickets.find(
                    (item) => item.id === ticket.id,
                  );
                  if (target) {
                    target.messages.push({
                      from: "admin",
                      text: reply.trim(),
                      at: new Date().toISOString(),
                    });
                    target.status = status;
                    log(
                      d,
                      `Support reply saved: ${target.id}; status ${status}`,
                      actor,
                    );
                  }
                });
                setReply("");
                setMessage(
                  "Reply saved to the shared conversation. No external notification was sent.",
                );
              }}
            >
              <label className="field">
                Support reply (no medical advice)
                <textarea
                  required
                  maxLength={3000}
                  rows={4}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                />
              </label>
              <label className="field">
                Status after reply
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as Ticket["status"])
                  }
                >
                  <option value="seen">Seen / investigating</option>
                  <option value="answered">Answered</option>
                  <option value="closed">Closed</option>
                </select>
              </label>
              {message && <Notice>{message}</Notice>}
              <button className="btn" type="submit">
                Save shared reply
              </button>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Cities() {
  const data = useData();
  const [pending, setPending] = useState<{
    name: string;
    online: boolean;
  } | null>(null);
  const [message, setMessage] = useState("");
  return (
    <div className="stack">
      <Heading
        title="City availability"
        description="Control the demo service footprint. Changes are visible to other roles using this browser."
      />
      {message && <Notice>{message}</Notice>}
      <div className="grid-2">
        {data.cities.map((city) => (
          <section className="card stack" key={city.name}>
            <div className="section-heading">
              <h2>{city.name}</h2>
              <Badge tone={city.online ? "green" : "amber"}>
                {city.online ? "Online" : "Offline"}
              </Badge>
            </div>
            <p className="muted">
              {data.shops.filter((shop) => shop.city === city.name).length}{" "}
              registered shops
            </p>
            <button
              className={`btn ${city.online ? "secondary" : ""}`}
              onClick={() =>
                setPending({ name: city.name, online: !city.online })
              }
            >
              {city.online ? "Take offline" : "Bring online"}
            </button>
          </section>
        ))}
      </div>
      {!data.cities.length && (
        <Empty title="No cities configured">
          City records must be added to the shared demo data.
        </Empty>
      )}
      {pending && (
        <Modal
          title={`${pending.online ? "Bring online" : "Take offline"}: ${pending.name}?`}
          onClose={() => setPending(null)}
        >
          <div className="stack">
            <p>
              This changes the shared demo city flag to{" "}
              {pending.online ? "online" : "offline"}. It does not change
              individual shop opening hours or any live service.
            </p>
            <button
              className={`btn ${pending.online ? "" : "danger"}`}
              onClick={() => {
                updateData((d) => {
                  const city = d.cities.find(
                    (item) => item.name === pending.name,
                  );
                  if (city) {
                    city.online = pending.online;
                    log(
                      d,
                      `City ${city.name} set ${city.online ? "online" : "offline"}`,
                      actor,
                    );
                  }
                });
                setMessage(
                  `${pending.name} is now ${pending.online ? "online" : "offline"} in the demo. Change recorded.`,
                );
                setPending(null);
              }}
            >
              Confirm change
            </button>
            <button className="btn secondary" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Policies() {
  const data = useData();
  const [editing, setEditing] = useState<string | null>(null);
  const [version, setVersion] = useState("");
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  return (
    <div className="stack">
      <Heading
        title="Policy drafts"
        description="Maintain readable, versioned demo policies. Saving a draft does not constitute legal approval."
      />
      <Notice tone="amber">
        All policies are drafts, not legally reviewed. Saved text is shared with
        the demo policy screens; there is no separate publishing workflow.
      </Notice>
      {message && <Notice>{message}</Notice>}
      {data.policies.map((policy) => (
        <section className="card stack" key={policy.title}>
          <div className="section-heading">
            <h2>{policy.title}</h2>
            <Badge tone="amber">Draft / v{policy.version}</Badge>
          </div>
          <p className="admin-policy">{policy.text}</p>
          <button
            className="btn secondary"
            onClick={() => {
              setEditing(policy.title);
              setVersion(policy.version);
              setText(policy.text);
              setMessage("");
            }}
          >
            Edit draft
          </button>
        </section>
      ))}
      {!data.policies.length && (
        <Empty title="No policy drafts">
          No policies are present in the shared demo data.
        </Empty>
      )}
      {editing !== null && (
        <Modal title={`Edit ${editing}`} onClose={() => setEditing(null)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!version.trim() || !text.trim()) {
                setMessage("Version and policy text cannot be blank.");
                return;
              }
              updateData((d) => {
                const policy = d.policies.find(
                  (item) => item.title === editing,
                );
                if (policy) {
                  const previous = policy.version;
                  policy.version = version.trim();
                  policy.text = text.trim();
                  log(
                    d,
                    `Policy draft saved: ${policy.title}, version ${previous} -> ${policy.version}; not legally reviewed`,
                    actor,
                  );
                }
              });
              setEditing(null);
              setMessage(
                "Draft saved to this browser. It has not been legally reviewed.",
              );
            }}
          >
            <label className="field">
              Draft version
              <input
                required
                maxLength={30}
                value={version}
                onChange={(e) => setVersion(e.target.value)}
              />
            </label>
            <label className="field">
              Draft text
              <textarea
                required
                rows={10}
                maxLength={15000}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <Notice>
              Not legally reviewed. Do not treat this draft as production legal
              guidance.
            </Notice>
            {message && <Notice>{message}</Notice>}
            <button className="btn" type="submit">
              Save draft
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

const rightsStages = ["received", "in_review", "completed"];
function Rights() {
  const data = useData();
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const request = data.rights.find((item) => item.id === pending);
  return (
    <div className="stack">
      <Heading
        title="Data-rights requests"
        description="Track request handling in this local demo. Verify identity outside this prototype before handling real personal data."
      />
      <Notice>
        Completing a request changes its tracking status only. It does not erase
        production data, verify identity, or fulfill a legal request. Exports
        contain only the selected request record.
      </Notice>
      {message && <Notice>{message}</Notice>}
      {data.rights.map((item) => {
        const index = rightsStages.indexOf(item.status);
        return (
          <section className="card stack" key={item.id}>
            <div className="section-heading">
              <h2>{item.type} request</h2>
              <Badge>{item.status.replaceAll("_", " ")}</Badge>
            </div>
            <p>
              {item.name} <span className="muted">/ {item.id}</span>
            </p>
            <small className="muted">Received {date(item.createdAt)}</small>
            <div className="row">
              <button
                className="btn secondary"
                onClick={() => {
                  download(
                    `${item.id}-local-request.json`,
                    JSON.stringify(
                      {
                        demoOnly: true,
                        scope:
                          "Request tracking record only; not a complete personal-data export",
                        request: item,
                      },
                      null,
                      2,
                    ),
                    "application/json",
                  );
                  updateData((d) =>
                    log(d, `Local request-record export: ${item.id}`, actor),
                  );
                  setMessage(
                    "Local request-record JSON download initiated. This is not a complete data-access response.",
                  );
                }}
              >
                <Download size={16} /> Export request JSON
              </button>
              {index >= 0 && index < rightsStages.length - 1 && (
                <button className="btn" onClick={() => setPending(item.id)}>
                  {index === 0 ? "Start review" : "Mark demo completed"}
                </button>
              )}
            </div>
            {index < 0 && (
              <p className="muted">
                This status is not part of the demo progression; no automatic
                transition is available.
              </p>
            )}
          </section>
        );
      })}
      {!data.rights.length && (
        <Empty title="No data-rights requests">
          Requests submitted through the shared demo will appear here.
        </Empty>
      )}
      {request && (
        <Modal
          title="Update request tracking?"
          onClose={() => setPending(null)}
        >
          <div className="stack">
            <p>
              Advance {request.id} to{" "}
              {rightsStages[
                rightsStages.indexOf(request.status) + 1
              ]?.replaceAll("_", " ")}
              . No data will be erased or corrected by this action.
            </p>
            <button
              className="btn"
              onClick={() => {
                updateData((d) => {
                  const target = d.rights.find((item) => item.id === pending);
                  if (target) {
                    const index = rightsStages.indexOf(target.status);
                    if (index >= 0 && index < rightsStages.length - 1) {
                      const previous = target.status;
                      target.status = rightsStages[index + 1];
                      log(
                        d,
                        `Data-rights ${target.id}: ${previous} -> ${target.status}; demo tracking only, no erasure`,
                        actor,
                      );
                    }
                  }
                });
                setPending(null);
                setMessage(
                  "Demo tracking status updated and audited. No production data operation occurred.",
                );
              }}
            >
              Confirm tracking update
            </button>
            <button className="btn secondary" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function reportRows(data: Data): [string, number][] {
  return [
    ["Registered shops", data.shops.length],
    ["Open shops", data.shops.filter((shop) => shop.open).length],
    ["Online cities", data.cities.filter((city) => city.online).length],
    ["Availability requests", data.requests.length],
    [
      "Open support tickets",
      data.tickets.filter((ticket) => ticket.status !== "closed").length,
    ],
    [
      "Active bills",
      data.bills.filter((bill) => bill.status === "active").length,
    ],
    [
      "Active bill value INR",
      data.bills
        .filter((bill) => bill.status === "active")
        .reduce((sum, bill) => sum + bill.total, 0),
    ],
    ["Data-rights requests", data.rights.length],
  ];
}
function Reports() {
  const data = useData();
  const [message, setMessage] = useState("");
  const rows = reportRows(data);
  return (
    <div className="stack">
      <Heading
        title="Workspace reports"
        description="Current shared sample state, not live business analytics. Totals update when demo records change."
      />
      <Notice>
        Bill values represent shop sample bills, not subscription collections or
        platform revenue. There is no complete user registry, so no user count
        is inferred.
      </Notice>
      <button
        className="btn"
        onClick={() => {
          download(
            "ddh-demo-report.csv",
            "\uFEFFMetric,Value,Scope\r\n" +
              rows
                .map(
                  ([label, value]) =>
                    `"${label}",${value},"Browser demo snapshot"`,
                )
                .join("\r\n"),
            "text/csv;charset=utf-8",
          );
          updateData((d) =>
            log(d, "Aggregate demo report CSV exported", actor),
          );
          setMessage("CSV snapshot download initiated.");
        }}
      >
        <Download size={18} /> Download aggregate CSV
      </button>
      {message && <Notice>{message}</Notice>}
      <div className="card table-wrap">
        <table>
          <caption className="sr-only">Current demo totals</caption>
          <thead>
            <tr>
              <th scope="col">Metric</th>
              <th scope="col">Current value</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{label.includes("INR") ? money(value) : value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Activity data={data} />
      <section className="card stack">
        <h2>Requests by status</h2>
        {Array.from(
          new Set(data.requests.map((request) => request.status)),
        ).map((status) => (
          <div className="admin-list-row" key={status}>
            <span>{status.replaceAll("_", " ")}</span>
            <strong>
              {
                data.requests.filter((request) => request.status === status)
                  .length
              }
            </strong>
          </div>
        ))}
        {!data.requests.length && (
          <p className="muted">No availability requests in this snapshot.</p>
        )}
      </section>
    </div>
  );
}

function Logs() {
  const data = useData();
  const [query, setQuery] = useState("");
  const [who, setWho] = useState("all");
  const entries = data.audit.filter(
    (entry) =>
      `${entry.action} ${entry.id} ${entry.actor}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (who === "all" || entry.actor === who),
  );
  return (
    <div className="stack">
      <Heading
        title="Audit trail"
        description="A read-only view of shared demo actions, including private-access reasons and admin changes."
      />
      <Notice>
        Browser-local records are not tamper-proof or a production compliance
        audit. Do not put sensitive medical information into access reasons.
      </Notice>
      <div className="admin-filters">
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search action, reason, actor or ID"
        />
        <label className="field">
          Actor
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="all">All actors</option>
            {Array.from(new Set(data.audit.map((entry) => entry.actor))).map(
              (name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ),
            )}
          </select>
        </label>
      </div>
      <p className="muted">{entries.length} matching records / newest first</p>
      {entries.map((entry) => (
        <article className="card admin-audit" key={entry.id}>
          <span className="icon-tile">
            <ScrollText size={19} />
          </span>
          <div>
            <p>{entry.action}</p>
            <small className="muted">
              {entry.actor} / {date(entry.at)} / {entry.id}
            </small>
          </div>
        </article>
      ))}
      {!entries.length && (
        <Empty title="No matching audit records">
          Clear your search or choose all actors.
        </Empty>
      )}
    </div>
  );
}

export default function AdminApp() {
  useData();
  const storageError = getStorageError();
  return (
    <div className="admin-app">
      {storageError && <Notice tone="danger">{storageError}</Notice>}
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="shops">
          <Route index element={<Shops />} />
          <Route path=":id" element={<ShopDetail />} />
        </Route>
        <Route path="tickets" element={<Tickets />} />
        <Route path="reports" element={<Reports />} />
        <Route path="cities" element={<Cities />} />
        <Route path="policies" element={<Policies />} />
        <Route path="rights" element={<Rights />} />
        <Route path="logs" element={<Logs />} />
        <Route
          path="*"
          element={
            <div className="stack">
              <Back to="..">Dashboard</Back>
              <Empty title="Admin page not found">
                Return to the dashboard to choose an admin tool.
              </Empty>
            </div>
          }
        />
      </Routes>
    </div>
  );
}
