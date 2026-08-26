import React, { useState, useEffect, useMemo } from "react";
import {
  Coffee,
  History,
  Package,
  Plus,
  Minus,
  X,
  Copy,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Check,
  ShoppingBag,
  Trash2,
} from "lucide-react";

// ---------- Data dasar brand ----------
const MOODS = {
  calm: { label: "Calm", desc: "Tenang & menyegarkan", color: "#5F8B82", bg: "#E7F0ED", bgSoft: "#F1F6F4" },
  focus: { label: "Focus", desc: "Bantu fokus, bikin melek", color: "#B98A2E", bg: "#F5EAD3", bgSoft: "#FAF3E4" },
  comfort: { label: "Comfort", desc: "Hangat & menemani", color: "#A65A32", bg: "#F3E2D5", bgSoft: "#F8EEE5" },
  happy: { label: "Happy", desc: "Manis & bikin mood naik", color: "#C15678", bg: "#F6E0E7", bgSoft: "#FAEDF1" },
};

const MOOD_ORDER = ["calm", "focus", "comfort", "happy"];

const MENU = [
  { id: "matcha-latte", name: "Matcha Latte", price: 15000, mood: "calm", badge: "Best Seller" },
  { id: "avocado-matcha", name: "Avocado Matcha", price: 18000, mood: "calm", badge: "New" },
  { id: "koicha", name: 'Koicha "Pure Matcha"', price: 15000, mood: "calm", badge: "New" },

  { id: "americano", name: "Americano", price: 10000, mood: "focus" },
  { id: "kopisusu-basic", name: "Kopi Susu Basic", price: 12000, mood: "focus", badge: "New" },

  { id: "kopisusu-gulaaren", name: "Kopi Susu Gula Aren", price: 15000, mood: "comfort", badge: "Best Seller" },
  { id: "kopisusu-saltedcaramel", name: "Kopi Susu Salted Caramel", price: 18000, mood: "comfort" },
  { id: "royal-choco", name: "Royal Choco", price: 12000, mood: "comfort" },
  { id: "kopisusu-spanish", name: "Kopi Susu Spanish", price: 15000, mood: "comfort", badge: "New" },

  { id: "kopisusu-popcorn", name: "Kopi Susu Popcorn", price: 18000, mood: "happy", badge: "Best Seller" },
  { id: "mango-sunset", name: "Mango Sunset", price: 10000, mood: "happy" },
];

const DEFAULT_STOCK = [
  { id: "s1", name: "Kopi bubuk / biji", unit: "gram", qty: 2000, min: 500, step: 100 },
  { id: "s2", name: "Susu segar", unit: "ml", qty: 5000, min: 1000, step: 250 },
  { id: "s3", name: "Gula aren cair", unit: "ml", qty: 1500, min: 300, step: 100 },
  { id: "s4", name: "Sirup caramel", unit: "ml", qty: 1000, min: 200, step: 50 },
  { id: "s5", name: "Bubuk matcha", unit: "gram", qty: 500, min: 100, step: 25 },
  { id: "s6", name: "Coklat bubuk", unit: "gram", qty: 800, min: 200, step: 50 },
  { id: "s7", name: "Cup 16oz + tutup", unit: "pcs", qty: 100, min: 20, step: 10 },
  { id: "s8", name: "Sedotan", unit: "pcs", qty: 150, min: 30, step: 10 },
];

const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");

function dateKey(d) {
  const dt = new Date(d);
  return dt.toISOString().slice(0, 10);
}

function formatTanggal(key) {
  const dt = new Date(key + "T00:00:00");
  return dt.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

// ---------- App ----------
export default function App() {
  const [tab, setTab] = useState("kasir");
  const [orders, setOrders] = useState([]);
  const [stock, setStock] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [cart, setCart] = useState({}); // id -> qty
  const [payment, setPayment] = useState("cash");
  const [cartOpen, setCartOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    try {
      const rawOrders = localStorage.getItem("kuj_orders");
      const rawStock = localStorage.getItem("kuj_stock");
      setOrders(rawOrders ? JSON.parse(rawOrders) : []);
      const s = rawStock ? JSON.parse(rawStock) : DEFAULT_STOCK;
      setStock(s);
      if (!rawStock) localStorage.setItem("kuj_stock", JSON.stringify(DEFAULT_STOCK));
    } catch (e) {
      setOrders([]);
      setStock(DEFAULT_STOCK);
    } finally {
      setLoaded(true);
    }
  }, []);

  const saveOrders = (next) => {
    setOrders(next);
    try {
      localStorage.setItem("kuj_orders", JSON.stringify(next));
    } catch (e) {}
  };

  const saveStock = (next) => {
    setStock(next);
    try {
      localStorage.setItem("kuj_stock", JSON.stringify(next));
    } catch (e) {}
  };

  const cartItems = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({ ...MENU.find((m) => m.id === id), qty })),
    [cart]
  );
  const cartCount = cartItems.reduce((a, i) => a + i.qty, 0);
  const cartTotal = cartItems.reduce((a, i) => a + i.qty * i.price, 0);

  const addToCart = (id) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const decFromCart = (id) =>
    setCart((c) => {
      const next = { ...c, [id]: Math.max(0, (c[id] || 0) - 1) };
      return next;
    });
  const removeFromCart = (id) => setCart((c) => ({ ...c, [id]: 0 }));

  const submitOrder = async () => {
    if (cartItems.length === 0) return;
    const now = new Date();
    const order = {
      id: now.getTime(),
      dateKey: dateKey(now),
      time: now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
      items: cartItems.map(({ id, name, price, qty, mood }) => ({ id, name, price, qty, mood })),
      total: cartTotal,
      payment,
    };
    await saveOrders([order, ...orders]);
    setReceipt(order);
    setCart({});
    setCartOpen(false);
  };

  const receiptText = (order) => {
    if (!order) return "";
    const lines = [];
    lines.push("KOPI UJUNG JALAN");
    lines.push("Teman di Setiap Perjalanan");
    lines.push("-------------------------");
    lines.push(`${formatTanggal(order.dateKey)}  ${order.time}`);
    lines.push("-------------------------");
    order.items.forEach((i) => {
      lines.push(`${i.name} x${i.qty}`);
      lines.push(`  ${rupiah(i.price)} x ${i.qty} = ${rupiah(i.price * i.qty)}`);
    });
    lines.push("-------------------------");
    lines.push(`TOTAL: ${rupiah(order.total)}`);
    lines.push(`Bayar: ${order.payment === "cash" ? "Cash" : "QRIS"}`);
    lines.push("-------------------------");
    lines.push("Terima kasih! Sampai jumpa lagi :)");
    return lines.join("\n");
  };

  const copyReceipt = async (order) => {
    try {
      await navigator.clipboard.writeText(receiptText(order));
      setCopyStatus("Struk disalin!");
      setTimeout(() => setCopyStatus(""), 1800);
    } catch (e) {
      setCopyStatus("Gagal menyalin");
      setTimeout(() => setCopyStatus(""), 1800);
    }
  };

  if (!loaded) {
    return (
      <div style={{ ...S.app, alignItems: "center", justifyContent: "center", display: "flex" }}>
        <div style={{ color: "#7A6A57", fontFamily: FONT_BODY }}>Memuat...</div>
      </div>
    );
  }

  return (
    <div style={S.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 0; height: 0; }
        button { font-family: inherit; cursor: pointer; }
        input { font-family: inherit; }
      `}</style>

      <Header tab={tab} />

      <div style={S.content}>
        {tab === "kasir" && (
          <KasirView
            cart={cart}
            addToCart={addToCart}
            decFromCart={decFromCart}
          />
        )}
        {tab === "riwayat" && <RiwayatView orders={orders} onOpenReceipt={setReceipt} />}
        {tab === "stok" && <StokView stock={stock} saveStock={saveStock} />}
      </div>

      {tab === "kasir" && cartCount > 0 && !cartOpen && (
        <button style={S.cartBar} onClick={() => setCartOpen(true)}>
          <span style={S.cartBarLeft}>
            <ShoppingBag size={18} />
            <span style={{ marginLeft: 8 }}>{cartCount} item</span>
          </span>
          <span style={S.cartBarRight}>{rupiah(cartTotal)}</span>
        </button>
      )}

      <BottomNav tab={tab} setTab={setTab} />

      {cartOpen && (
        <CartSheet
          items={cartItems}
          total={cartTotal}
          payment={payment}
          setPayment={setPayment}
          onAdd={addToCart}
          onDec={decFromCart}
          onRemove={removeFromCart}
          onClose={() => setCartOpen(false)}
          onSubmit={submitOrder}
        />
      )}

      {receipt && (
        <ReceiptModal
          order={receipt}
          onClose={() => setReceipt(null)}
          onCopy={() => copyReceipt(receipt)}
          copyStatus={copyStatus}
        />
      )}
    </div>
  );
}

// ---------- Header ----------
const TAB_TITLES = { kasir: "Kasir", riwayat: "Riwayat Penjualan", stok: "Stok Bahan" };

function Header({ tab }) {
  return (
    <div style={S.header}>
      <div>
        <div style={S.brand}>Kopi Ujung Jalan</div>
        <div style={S.tagline}>Teman di Setiap Perjalanan</div>
      </div>
      <div style={S.tabPill}>{TAB_TITLES[tab]}</div>
    </div>
  );
}

// ---------- Kasir ----------
function KasirView({ cart, addToCart, decFromCart }) {
  return (
    <div style={{ paddingBottom: 12 }}>
      {MOOD_ORDER.map((moodKey) => {
        const mood = MOODS[moodKey];
        const items = MENU.filter((m) => m.mood === moodKey);
        return (
          <div key={moodKey} style={{ marginBottom: 22 }}>
            <div style={S.moodHeader}>
              <span style={{ ...S.moodDot, background: mood.color }} />
              <div>
                <div style={{ ...S.moodLabel, color: mood.color }}>{mood.label}</div>
                <div style={S.moodDesc}>{mood.desc}</div>
              </div>
            </div>
            <div style={S.menuGrid}>
              {items.map((item) => {
                const qty = cart[item.id] || 0;
                return (
                  <div key={item.id} style={{ ...S.menuCard, borderColor: qty > 0 ? mood.color : "#EAE0D2" }}>
                    {item.badge && (
                      <span style={{ ...S.badge, background: mood.bg, color: mood.color }}>{item.badge}</span>
                    )}
                    <div style={S.menuName}>{item.name}</div>
                    <div style={S.menuPrice}>{rupiah(item.price)}</div>
                    {qty === 0 ? (
                      <button style={{ ...S.addBtn, background: mood.color }} onClick={() => addToCart(item.id)}>
                        <Plus size={15} /> Tambah
                      </button>
                    ) : (
                      <div style={S.qtyRow}>
                        <button style={{ ...S.qtyBtn, borderColor: mood.color, color: mood.color }} onClick={() => decFromCart(item.id)}>
                          <Minus size={14} />
                        </button>
                        <span style={{ ...S.qtyNum, color: mood.color }}>{qty}</span>
                        <button style={{ ...S.qtyBtn, borderColor: mood.color, color: mood.color }} onClick={() => addToCart(item.id)}>
                          <Plus size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Cart Sheet ----------
function CartSheet({ items, total, payment, setPayment, onAdd, onDec, onRemove, onClose, onSubmit }) {
  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={S.sheet} onClick={(e) => e.stopPropagation()}>
        <div style={S.sheetHandle} />
        <div style={S.sheetHeaderRow}>
          <div style={S.sheetTitle}>Pesanan</div>
          <button style={S.iconBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {items.length === 0 ? (
          <div style={{ padding: "30px 0", textAlign: "center", color: "#9A8A73" }}>Keranjang kosong</div>
        ) : (
          <div style={{ maxHeight: "34vh", overflowY: "auto", marginBottom: 12 }}>
            {items.map((item) => {
              const mood = MOODS[item.mood];
              return (
                <div key={item.id} style={S.cartRow}>
                  <span style={{ ...S.moodDot, background: mood.color, width: 8, height: 8 }} />
                  <div style={{ flex: 1, marginLeft: 10 }}>
                    <div style={S.cartItemName}>{item.name}</div>
                    <div style={S.cartItemPrice}>{rupiah(item.price)} x {item.qty}</div>
                  </div>
                  <button style={S.qtyBtnSmall} onClick={() => onDec(item.id)}>
                    <Minus size={13} />
                  </button>
                  <span style={{ width: 22, textAlign: "center", fontWeight: 700 }}>{item.qty}</span>
                  <button style={S.qtyBtnSmall} onClick={() => onAdd(item.id)}>
                    <Plus size={13} />
                  </button>
                  <button style={{ ...S.qtyBtnSmall, marginLeft: 6, borderColor: "#D9756A", color: "#D9756A" }} onClick={() => onRemove(item.id)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div style={S.paymentRow}>
          <button
            style={{ ...S.paymentBtn, ...(payment === "cash" ? S.paymentBtnActive : {}) }}
            onClick={() => setPayment("cash")}
          >
            Cash
          </button>
          <button
            style={{ ...S.paymentBtn, ...(payment === "qris" ? S.paymentBtnActive : {}) }}
            onClick={() => setPayment("qris")}
          >
            QRIS
          </button>
        </div>

        <div style={S.totalRow}>
          <span>Total</span>
          <span style={S.totalVal}>{rupiah(total)}</span>
        </div>

        <button style={S.submitBtn} disabled={items.length === 0} onClick={onSubmit}>
          Buat Pesanan
        </button>
      </div>
    </div>
  );
}

// ---------- Receipt Modal ----------
function ReceiptModal({ order, onClose, onCopy, copyStatus }) {
  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={{ ...S.sheet, maxHeight: "80vh" }} onClick={(e) => e.stopPropagation()}>
        <div style={S.sheetHandle} />
        <div style={{ textAlign: "center", marginBottom: 4 }}>
          <div style={{ ...S.checkCircle }}>
            <Check size={22} color="#fff" />
          </div>
          <div style={S.sheetTitle}>Pesanan Dibuat</div>
          <div style={{ color: "#9A8A73", fontSize: 13 }}>{formatTanggal(order.dateKey)} · {order.time}</div>
        </div>

        <div style={S.receiptBox}>
          <div style={{ textAlign: "center", marginBottom: 8 }}>
            <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 }}>KOPI UJUNG JALAN</div>
            <div style={{ fontSize: 11, color: "#9A8A73" }}>Teman di Setiap Perjalanan</div>
          </div>
          <div style={S.receiptDivider} />
          {order.items.map((i, idx) => (
            <div key={idx} style={S.receiptItemRow}>
              <span>{i.name} x{i.qty}</span>
              <span>{rupiah(i.price * i.qty)}</span>
            </div>
          ))}
          <div style={S.receiptDivider} />
          <div style={{ ...S.receiptItemRow, fontWeight: 800 }}>
            <span>TOTAL</span>
            <span>{rupiah(order.total)}</span>
          </div>
          <div style={{ ...S.receiptItemRow, color: "#9A8A73", fontSize: 12 }}>
            <span>Metode bayar</span>
            <span>{order.payment === "cash" ? "Cash" : "QRIS"}</span>
          </div>
        </div>

        <button style={S.copyBtn} onClick={onCopy}>
          <Copy size={15} /> {copyStatus || "Salin Teks Struk"}
        </button>
        <button style={{ ...S.submitBtn, marginTop: 8 }} onClick={onClose}>
          Selesai
        </button>
      </div>
    </div>
  );
}

// ---------- Riwayat ----------
function RiwayatView({ orders, onOpenReceipt }) {
  const [day, setDay] = useState(dateKey(new Date()));

  const dayOrders = useMemo(() => orders.filter((o) => o.dateKey === day), [orders, day]);
  const total = dayOrders.reduce((a, o) => a + o.total, 0);
  const count = dayOrders.length;

  const moodTally = useMemo(() => {
    const t = { calm: 0, focus: 0, comfort: 0, happy: 0 };
    dayOrders.forEach((o) => o.items.forEach((i) => (t[i.mood] += i.qty)));
    return t;
  }, [dayOrders]);
  const moodTotal = Object.values(moodTally).reduce((a, b) => a + b, 0);
  const topMood = moodTotal > 0 ? Object.entries(moodTally).sort((a, b) => b[1] - a[1])[0][0] : null;

  const shiftDay = (delta) => {
    const d = new Date(day + "T00:00:00");
    d.setDate(d.getDate() + delta);
    setDay(dateKey(d));
  };

  return (
    <div style={{ paddingBottom: 20 }}>
      <div style={S.dateNav}>
        <button style={S.iconBtn} onClick={() => shiftDay(-1)}>
          <ChevronLeft size={20} />
        </button>
        <div style={S.dateLabel}>{formatTanggal(day)}</div>
        <button style={S.iconBtn} onClick={() => shiftDay(1)} disabled={day >= dateKey(new Date())}>
          <ChevronRight size={20} />
        </button>
      </div>

      <div style={S.summaryGrid}>
        <div style={S.summaryCard}>
          <div style={S.summaryLabel}>Total Omzet</div>
          <div style={S.summaryVal}>{rupiah(total)}</div>
        </div>
        <div style={S.summaryCard}>
          <div style={S.summaryLabel}>Transaksi</div>
          <div style={S.summaryVal}>{count}</div>
        </div>
      </div>

      {moodTotal > 0 && (
        <div style={S.moodMeterBox}>
          <div style={S.summaryLabel}>Rasa Meter Hari Ini</div>
          <div style={S.moodMeter}>
            {MOOD_ORDER.map((m) =>
              moodTally[m] > 0 ? (
                <div
                  key={m}
                  style={{
                    width: `${(moodTally[m] / moodTotal) * 100}%`,
                    background: MOODS[m].color,
                  }}
                />
              ) : null
            )}
          </div>
          <div style={{ fontSize: 12, color: "#9A8A73", marginTop: 6 }}>
            Mood terlaris: <span style={{ color: MOODS[topMood].color, fontWeight: 700 }}>{MOODS[topMood].label}</span>
          </div>
        </div>
      )}

      <div style={{ marginTop: 18 }}>
        {dayOrders.length === 0 ? (
          <div style={{ textAlign: "center", color: "#9A8A73", padding: "30px 0" }}>Belum ada transaksi di tanggal ini</div>
        ) : (
          dayOrders.map((o) => (
            <button key={o.id} style={S.orderRow} onClick={() => onOpenReceipt(o)}>
              <div style={{ textAlign: "left" }}>
                <div style={{ fontWeight: 700 }}>{o.time}</div>
                <div style={{ fontSize: 12, color: "#9A8A73" }}>
                  {o.items.reduce((a, i) => a + i.qty, 0)} item · {o.payment === "cash" ? "Cash" : "QRIS"}
                </div>
              </div>
              <div style={{ fontWeight: 700 }}>{rupiah(o.total)}</div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ---------- Stok ----------
function StokView({ stock, saveStock }) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", qty: "", unit: "gram", min: "" });

  const adjust = (id, delta) => {
    const next = stock.map((s) => (s.id === id ? { ...s, qty: Math.max(0, s.qty + delta) } : s));
    saveStock(next);
  };

  const removeItem = (id) => {
    saveStock(stock.filter((s) => s.id !== id));
  };

  const submitAdd = () => {
    if (!form.name.trim() || form.qty === "") return;
    const item = {
      id: "s" + Date.now(),
      name: form.name.trim(),
      qty: Number(form.qty) || 0,
      unit: form.unit,
      min: Number(form.min) || 0,
      step: form.unit === "pcs" ? 10 : 50,
    };
    saveStock([...stock, item]);
    setForm({ name: "", qty: "", unit: "gram", min: "" });
    setAdding(false);
  };

  return (
    <div style={{ paddingBottom: 20 }}>
      {stock.map((item) => {
        const low = item.qty <= item.min;
        return (
          <div key={item.id} style={{ ...S.stockCard, borderColor: low ? "#C15678" : "#EAE0D2" }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={S.stockName}>{item.name}</div>
                {low && <AlertTriangle size={14} color="#C15678" />}
              </div>
              <div style={{ fontSize: 13, color: low ? "#C15678" : "#9A8A73" }}>
                {item.qty.toLocaleString("id-ID")} {item.unit} {low ? "· stok menipis" : `· min ${item.min}`}
              </div>
            </div>
            <button style={S.qtyBtnSmall} onClick={() => adjust(item.id, -item.step)}>
              <Minus size={13} />
            </button>
            <button style={{ ...S.qtyBtnSmall, marginLeft: 6 }} onClick={() => adjust(item.id, item.step)}>
              <Plus size={13} />
            </button>
            <button style={{ ...S.qtyBtnSmall, marginLeft: 6, borderColor: "#D9756A", color: "#D9756A" }} onClick={() => removeItem(item.id)}>
              <Trash2 size={13} />
            </button>
          </div>
        );
      })}

      {!adding ? (
        <button style={S.addStockBtn} onClick={() => setAdding(true)}>
          <Plus size={16} /> Tambah Bahan
        </button>
      ) : (
        <div style={S.addStockForm}>
          <input
            style={S.input}
            placeholder="Nama bahan"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <input
              style={{ ...S.input, flex: 1 }}
              placeholder="Jumlah"
              type="number"
              value={form.qty}
              onChange={(e) => setForm({ ...form, qty: e.target.value })}
            />
            <select style={{ ...S.input, flex: 1 }} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
              <option value="gram">gram</option>
              <option value="ml">ml</option>
              <option value="pcs">pcs</option>
            </select>
          </div>
          <input
            style={{ ...S.input, marginTop: 8 }}
            placeholder="Batas minimum (opsional)"
            type="number"
            value={form.min}
            onChange={(e) => setForm({ ...form, min: e.target.value })}
          />
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button style={{ ...S.submitBtn, flex: 1, margin: 0 }} onClick={submitAdd}>
              Simpan
            </button>
            <button style={{ ...S.paymentBtn, flex: 1 }} onClick={() => setAdding(false)}>
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Bottom Nav ----------
function BottomNav({ tab, setTab }) {
  const items = [
    { key: "kasir", label: "Kasir", icon: Coffee },
    { key: "riwayat", label: "Riwayat", icon: History },
    { key: "stok", label: "Stok", icon: Package },
  ];
  return (
    <div style={S.bottomNav}>
      {items.map(({ key, label, icon: Icon }) => (
        <button key={key} style={S.navBtn} onClick={() => setTab(key)}>
          <Icon size={20} color={tab === key ? "#A65A32" : "#B3A490"} />
          <span style={{ ...S.navLabel, color: tab === key ? "#A65A32" : "#B3A490", fontWeight: tab === key ? 700 : 500 }}>
            {label}
          </span>
          {tab === key && <span style={S.navDot} />}
        </button>
      ))}
    </div>
  );
}

// ---------- Styles ----------
const FONT_DISPLAY = "'Fraunces', serif";
const FONT_BODY = "'Plus Jakarta Sans', sans-serif";

const S = {
  app: {
    fontFamily: FONT_BODY,
    background: "#F6F0E4",
    color: "#2B2015",
    minHeight: "100vh",
    maxWidth: 480,
    margin: "0 auto",
    position: "relative",
    paddingBottom: 78,
  },
  header: {
    padding: "18px 18px 14px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottom: "1px solid #EAE0D2",
    background: "#FBF7EE",
    position: "sticky",
    top: 0,
    zIndex: 5,
  },
  brand: { fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 20, letterSpacing: 0.2 },
  tagline: { fontSize: 12, color: "#9A8A73", marginTop: 2 },
  tabPill: {
    fontSize: 11,
    fontWeight: 700,
    color: "#A65A32",
    background: "#F3E2D5",
    padding: "5px 10px",
    borderRadius: 20,
    marginTop: 2,
  },
  content: { padding: "16px 16px 0" },

  moodHeader: { display: "flex", alignItems: "center", gap: 10, marginBottom: 10 },
  moodDot: { width: 12, height: 12, borderRadius: 99, flexShrink: 0 },
  moodLabel: { fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 16 },
  moodDesc: { fontSize: 11.5, color: "#9A8A73" },

  menuGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  menuCard: {
    background: "#FFFDF9",
    border: "1.5px solid #EAE0D2",
    borderRadius: 14,
    padding: 12,
    position: "relative",
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  badge: {
    position: "absolute",
    top: 10,
    right: 10,
    fontSize: 9.5,
    fontWeight: 700,
    padding: "2px 7px",
    borderRadius: 20,
  },
  menuName: { fontWeight: 700, fontSize: 13.5, paddingRight: 40, lineHeight: 1.25 },
  menuPrice: { fontSize: 12.5, color: "#7A6A57", fontWeight: 600 },
  addBtn: {
    marginTop: 4,
    border: "none",
    color: "#fff",
    borderRadius: 10,
    padding: "7px 0",
    fontSize: 12.5,
    fontWeight: 700,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  qtyRow: { display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    border: "1.5px solid",
    background: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyNum: { fontWeight: 800, fontSize: 14 },

  cartBar: {
    position: "fixed",
    left: "50%",
    transform: "translateX(-50%)",
    bottom: 74,
    width: "calc(100% - 32px)",
    maxWidth: 448,
    background: "#2B2015",
    color: "#fff",
    border: "none",
    borderRadius: 14,
    padding: "13px 16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontWeight: 700,
    fontSize: 14,
    zIndex: 8,
    boxShadow: "0 8px 20px rgba(43,32,21,0.25)",
  },
  cartBarLeft: { display: "flex", alignItems: "center" },
  cartBarRight: {},

  bottomNav: {
    position: "fixed",
    left: "50%",
    transform: "translateX(-50%)",
    bottom: 0,
    width: "100%",
    maxWidth: 480,
    background: "#FBF7EE",
    borderTop: "1px solid #EAE0D2",
    display: "flex",
    padding: "10px 0 14px",
    zIndex: 9,
  },
  navBtn: {
    flex: 1,
    background: "none",
    border: "none",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 3,
    position: "relative",
  },
  navLabel: { fontSize: 11 },
  navDot: { position: "absolute", top: -10, width: 4, height: 4, borderRadius: 99, background: "#A65A32" },

  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(43,32,21,0.45)",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    zIndex: 20,
  },
  sheet: {
    background: "#FBF7EE",
    width: "100%",
    maxWidth: 480,
    borderRadius: "22px 22px 0 0",
    padding: "10px 18px 22px",
    maxHeight: "88vh",
    overflowY: "auto",
  },
  sheetHandle: { width: 40, height: 4, background: "#EAE0D2", borderRadius: 99, margin: "4px auto 14px" },
  sheetHeaderRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sheetTitle: { fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 18 },
  iconBtn: { background: "none", border: "none", padding: 4, color: "#2B2015" },

  cartRow: { display: "flex", alignItems: "center", padding: "9px 0", borderBottom: "1px solid #F0E9DB" },
  cartItemName: { fontWeight: 700, fontSize: 13.5 },
  cartItemPrice: { fontSize: 11.5, color: "#9A8A73" },
  qtyBtnSmall: {
    width: 24,
    height: 24,
    borderRadius: 7,
    border: "1.5px solid #EAE0D2",
    background: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#2B2015",
  },

  paymentRow: { display: "flex", gap: 8, marginTop: 4, marginBottom: 14 },
  paymentBtn: {
    flex: 1,
    padding: "10px 0",
    borderRadius: 12,
    border: "1.5px solid #EAE0D2",
    background: "#fff",
    fontWeight: 700,
    fontSize: 13.5,
    color: "#7A6A57",
  },
  paymentBtnActive: { background: "#2B2015", borderColor: "#2B2015", color: "#fff" },

  totalRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", fontWeight: 700, fontSize: 15 },
  totalVal: { fontFamily: FONT_DISPLAY, fontSize: 19 },
  submitBtn: {
    width: "100%",
    background: "#A65A32",
    color: "#fff",
    border: "none",
    borderRadius: 14,
    padding: "14px 0",
    fontWeight: 700,
    fontSize: 15,
    marginTop: 4,
  },

  checkCircle: {
    width: 42,
    height: 42,
    borderRadius: 99,
    background: "#5F8B82",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 8px",
  },
  receiptBox: {
    background: "#fff",
    border: "1px dashed #D8CBB4",
    borderRadius: 14,
    padding: 16,
    margin: "14px 0",
  },
  receiptDivider: { borderTop: "1px dashed #D8CBB4", margin: "8px 0" },
  receiptItemRow: { display: "flex", justifyContent: "space-between", fontSize: 13, padding: "3px 0" },
  copyBtn: {
    width: "100%",
    background: "#fff",
    border: "1.5px solid #EAE0D2",
    borderRadius: 14,
    padding: "12px 0",
    fontWeight: 700,
    fontSize: 13.5,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    color: "#2B2015",
  },

  dateNav: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  dateLabel: { fontWeight: 700, fontSize: 13.5, textAlign: "center", flex: 1 },

  summaryGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  summaryCard: { background: "#FFFDF9", border: "1.5px solid #EAE0D2", borderRadius: 14, padding: 14 },
  summaryLabel: { fontSize: 11.5, color: "#9A8A73", fontWeight: 600 },
  summaryVal: { fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 19, marginTop: 2 },

  moodMeterBox: { background: "#FFFDF9", border: "1.5px solid #EAE0D2", borderRadius: 14, padding: 14, marginTop: 10 },
  moodMeter: { display: "flex", height: 10, borderRadius: 99, overflow: "hidden", marginTop: 8, background: "#F0E9DB" },

  orderRow: {
    width: "100%",
    background: "#FFFDF9",
    border: "1.5px solid #EAE0D2",
    borderRadius: 14,
    padding: "12px 14px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },

  stockCard: {
    background: "#FFFDF9",
    border: "1.5px solid #EAE0D2",
    borderRadius: 14,
    padding: "12px 14px",
    display: "flex",
    alignItems: "center",
    marginBottom: 8,
  },
  stockName: { fontWeight: 700, fontSize: 13.5 },
  addStockBtn: {
    width: "100%",
    background: "none",
    border: "1.5px dashed #C8B79C",
    borderRadius: 14,
    padding: "12px 0",
    color: "#7A6A57",
    fontWeight: 700,
    fontSize: 13.5,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 6,
  },
  addStockForm: { background: "#FFFDF9", border: "1.5px solid #EAE0D2", borderRadius: 14, padding: 14, marginTop: 6 },
  input: {
    width: "100%",
    border: "1.5px solid #EAE0D2",
    borderRadius: 10,
    padding: "9px 10px",
    fontSize: 13.5,
    background: "#fff",
    color: "#2B2015",
  },
};
