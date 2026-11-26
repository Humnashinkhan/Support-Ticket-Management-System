import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios";
import { CATEGORIES, PRIORITIES } from "../utils/format";

const TicketForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "general",
    priority: "medium",
  });
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Edit mode: load the existing ticket
  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/tickets/${id}`)
      .then(({ data }) => {
        const { title, description, category, priority } = data.ticket;
        setForm({ title, description, category, priority });
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isEdit) {
        await api.put(`/tickets/${id}`, form);
        navigate(`/tickets/${id}`);
      } else {
        const { data } = await api.post("/tickets", form);
        navigate(`/tickets/${data.ticket._id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="center-text">Loading...</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="page-title mb-4">{isEdit ? "Edit Ticket" : "New Ticket"}</h1>

      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Title</label>
          <input name="title" value={form.title} onChange={handleChange} maxLength={100} required />

          <label>Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            maxLength={2000}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label>Category</label>
              <select name="category" value={form.category} onChange={handleChange}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="capitalize">{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Priority</label>
              <select name="priority" value={form.priority} onChange={handleChange}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : isEdit ? "Save changes" : "Submit ticket"}
            </button>
            <Link to={isEdit ? `/tickets/${id}` : "/tickets"} className="btn btn-light no-underline !text-ink">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TicketForm;