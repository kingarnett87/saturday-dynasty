import puppeteer from "puppeteer";

const APP_ID = "sq0idp-46hVLcvwozVM_yHV9fmolQ";
const LOCATION_ID = "LBDVBYTEHNCP3";
const ORIGIN = "https://saturday-dynasty.web.app";

const events = [];

const browser = await puppeteer.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

try {
  const page = await browser.newPage();

  page.on("response", async (response) => {
    const url = response.url();
    if (!url.includes("hydrate")) return;

    let body = "";
    try {
      body = await response.text();
    } catch {
      body = "(unavailable)";
    }

    events.push({
      url,
      status: response.status(),
      body: body.slice(0, 300),
    });
  });

  await page.goto(ORIGIN, {
    waitUntil: "networkidle2",
    timeout: 60000,
  });

  const result = await page.evaluate(
    async ({ appId, locationId }) => {
      const log = [];

      if (!window.Square) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src =
            "https://web.squarecdn.com/v1/square.js";
          script.onload = resolve;
          script.onerror = () =>
            reject(new Error("SDK load failed"));
          document.body.appendChild(script);
        });
      }

      log.push("before payments");
      const payments = await window.Square.payments(
        appId,
        locationId
      );
      log.push("after payments");

      await new Promise((r) => setTimeout(r, 2000));

      const container = document.createElement("div");
      container.style.width = "320px";
      container.style.height = "120px";
      document.body.appendChild(container);

      try {
        log.push("before card");
        const card = await payments.card();
        log.push("after card");
        await card.attach(container);
        log.push("after attach");
        return { ok: true, log };
      } catch (error) {
        return {
          ok: false,
          log,
          error: error?.message || String(error),
        };
      }
    },
    { appId: APP_ID, locationId: LOCATION_ID }
  );

  await new Promise((resolve) => setTimeout(resolve, 3000));

  console.log(
    JSON.stringify({ result, hydrateEvents: events }, null, 2)
  );
} finally {
  await browser.close();
}
