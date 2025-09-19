import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Grid,
  TextField,
  Button,
  Card,
  CardContent,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
} from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

// Helper utilities
function isValidURL(value) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch (e) {
    return false;
  }
}

function generateRandomShortcode(length = 6) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function calculateExpiry(minutes) {
  if (!minutes || minutes <= 0) return null;
  return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}

const STORAGE_KEY = "shortener_urls_v1";

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function writeStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {}
}

// Simulated API
function apiCreateShortUrl({ originalUrl, validityMinutes, preferredShortcode }) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (!isValidURL(originalUrl)) return reject({ message: "Malformed URL" });

      const storage = readStorage();
      let shortcode = preferredShortcode ? preferredShortcode.trim() : generateRandomShortcode();
      if (storage.find((s) => s.shortcode === shortcode)) return reject({ message: "Shortcode already exists" });

      const record = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        originalUrl,
        shortcode,
        shortUrl: `http://localhost:3000/r/${shortcode}`,
        createdAt: new Date().toISOString(),
        expiryAt: calculateExpiry(validityMinutes),
        clicks: 0,
      };

      storage.unshift(record);
      writeStorage(storage);
      resolve(record);
    }, 300);
  });
}

function apiIncrementClick(shortcode) {
  const storage = readStorage();
  const item = storage.find((s) => s.shortcode === shortcode);
  if (!item) return null;
  item.clicks = (item.clicks || 0) + 1;
  writeStorage(storage);
  return item;
}

// Components
function Header() {
  return (
    <AppBar position="static">
      <Toolbar>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          URL Shortener
        </Typography>
        <Button color="inherit" component={Link} to="/">
          Shorten
        </Button>
        <Button color="inherit" component={Link} to="/stats">
          Statistics
        </Button>
      </Toolbar>
    </AppBar>
  );
}

function ShortenerPage() {
  const [rows, setRows] = useState(() =>
    Array.from({ length: 5 }, () => ({ originalUrl: "", validityMinutes: "", preferredShortcode: "", result: null }))
  );
  const [message, setMessage] = useState(null);

  function updateRow(index, patch) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  async function handleShortenAll() {
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.originalUrl.trim()) continue;

      if (!isValidURL(r.originalUrl)) {
        updateRow(i, { result: null });
        setMessage({ severity: "error", text: `Row ${i + 1}: Invalid URL` });
        continue;
      }

      try {
        const res = await apiCreateShortUrl({
          originalUrl: r.originalUrl.trim(),
          validityMinutes: r.validityMinutes ? Number(r.validityMinutes) : null,
          preferredShortcode: r.preferredShortcode ? r.preferredShortcode.trim() : null,
        });
        updateRow(i, { result: res });
        setMessage({ severity: "success", text: `Row ${i + 1}: Short URL created` });
      } catch (err) {
        updateRow(i, { result: null });
        setMessage({ severity: "error", text: `Row ${i + 1}: ${err.message}` });
      }
    }
  }

  function copyToClipboard(text) {
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => setMessage({ severity: "success", text: "Copied!" }));
  }

  return (
    <Container sx={{ mt: 4 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Create short links (up to 5)
      </Typography>
      <Grid container spacing={2}>
        {rows.map((r, idx) => (
          <Grid item xs={12} key={idx}>
            <Card>
              <CardContent>
                <Grid container spacing={1} alignItems="center">
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label={`Original URL (row ${idx + 1})`}
                      value={r.originalUrl}
                      onChange={(e) => updateRow(idx, { originalUrl: e.target.value })}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <TextField
                      fullWidth
                      label="Validity (minutes)"
                      value={r.validityMinutes}
                      onChange={(e) => updateRow(idx, { validityMinutes: e.target.value })}
                      size="small"
                      type="number"
                    />
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <TextField
                      fullWidth
                      label="Preferred shortcode"
                      value={r.preferredShortcode}
                      onChange={(e) => updateRow(idx, { preferredShortcode: e.target.value })}
                      size="small"
                    />
                  </Grid>

                  {r.result && (
                    <Grid item xs={12}>
                      <Typography>
                        Short URL:{" "}
                        <a href={r.result.shortUrl} target="_blank" rel="noreferrer">
                          {r.result.shortUrl}
                        </a>
                      </Typography>
                      <IconButton onClick={() => copyToClipboard(r.result.shortUrl)}>
                        <ContentCopyIcon />
                      </IconButton>
                    </Grid>
                  )}
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        ))}
        <Grid item xs={12}>
          <Button variant="contained" onClick={handleShortenAll}>
            Shorten All
          </Button>
        </Grid>
      </Grid>
      <Snackbar open={!!message} autoHideDuration={3000} onClose={() => setMessage(null)}>
        {message && <Alert severity={message.severity}>{message.text}</Alert>}
      </Snackbar>
    </Container>
  );
}

function StatsPage() {
  const [data, setData] = useState(readStorage());
  const [filter, setFilter] = useState("");

  function refresh() {
    setData(readStorage());
  }

  function handleClickShortUrl(shortcode) {
    const updated = apiIncrementClick(shortcode);
    if (updated) window.open(updated.originalUrl, "_blank");
    else alert("Link not found.");
  }

  const filtered = data.filter((d) => !filter || d.originalUrl.includes(filter) || d.shortcode.includes(filter));

  return (
    <Container sx={{ mt: 4 }}>
      <Typography variant="h5">Statistics</Typography>
      <TextField fullWidth placeholder="Search" value={filter} onChange={(e) => setFilter(e.target.value)} size="small" sx={{ mb: 2 }} />
      <Button variant="outlined" onClick={refresh}>
        Refresh
      </Button>
      <TableContainer component={Paper} sx={{ mt: 2 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Original URL</TableCell>
              <TableCell>Short URL</TableCell>
              <TableCell>Shortcode</TableCell>
              <TableCell>Clicks</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((row) => {
              const sc = row.shortcode;
              return (
                <TableRow key={row.id}>
                  <TableCell>{row.originalUrl}</TableCell>
                  <TableCell>
                    <a href={row.shortUrl} onClick={(e) => { e.preventDefault(); handleClickShortUrl(sc); }}>
                      {row.shortUrl}
                    </a>
                  </TableCell>
                  <TableCell>{row.shortcode}</TableCell>
                  <TableCell>{row.clicks}</TableCell>
                  <TableCell>
                    <Button onClick={() => navigator.clipboard.writeText(row.shortUrl)}>Copy</Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route path="/" element={<ShortenerPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="*" element={<ShortenerPage />} />
      </Routes>
    </BrowserRouter>
  );
}
