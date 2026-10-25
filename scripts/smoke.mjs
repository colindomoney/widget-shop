const base = process.env.SHOP_API || "http://127.0.0.1:3000";

function jar() {
  const cookies = new Map();
  return {
    store(response) {
      const list = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
      for (const line of list) {
        const [pair] = line.split(";");
        const eq = pair.indexOf("=");
        cookies.set(pair.slice(0, eq).trim(), pair.slice(eq + 1));
      }
    },
    header() {
      return [...cookies].map(([key, value]) => `${key}=${value}`).join("; ");
    },
  };
}

async function main() {
  const cookies = jar();
  const email = `shopper-${Date.now()}@widgetshop.test`;
  let response = await fetch(`${base}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: "basket-check-pass",
      name: "Smoke Shopper",
      address: "1 Test Lane, Halifax",
    }),
  });
  cookies.store(response);
  if (!response.ok) throw new Error(`register ${response.status} ${await response.text()}`);

  response = await fetch(`${base}/api/products`);
  const products = await response.json();
  const bobbin = products.find((product) => product.name === "Bobbin");
  if (!bobbin) throw new Error("Bobbin is missing from the catalogue");

  response = await fetch(`${base}/api/basket`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookies.header() },
    body: JSON.stringify({ product_id: bobbin.id, quantity: 1 }),
  });
  if (!response.ok) throw new Error(`basket ${response.status} ${await response.text()}`);

  response = await fetch(`${base}/api/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookies.header() },
    body: JSON.stringify({
      items: [{ product_id: bobbin.id, quantity: 1, price_pence: bobbin.price_pence }],
      coupons: [],
    }),
  });
  const order = await response.json();
  if (!response.ok) throw new Error(`checkout ${response.status} ${JSON.stringify(order)}`);
  if (order.total_pence !== bobbin.price_pence) {
    throw new Error(`total ${order.total_pence} did not match the Bobbin price ${bobbin.price_pence}`);
  }
  console.log(`order ${order.id} total ${order.total_pence}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
