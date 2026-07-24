import puppeteer from "puppeteer";

const APP_ID = "sq0idp-46hVLcvwozVM_yHV9fmolQ";
const LOCATION_ID = "LBDVBYTEHNCP3";
const ORIGIN = "https://saturday-dynasty.web.app";

const hydrateRequests = [];

const browser = await puppeteer.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

try {
  const page = await browser.newPage();

  page.on("response", async (response) => {
    const url = response.url();
    if (url.includes("hydrate")) {
      let body = "";
      try {
        body = await response.text();
      } catch {
        body = "(unavailable)";
      }

      hydrateRequests.push({
        url,
        status: response.status(),
        ok: response.ok(),
        body: body.slice(0, 500),
      });
    }
  });

  await page.goto(ORIGIN, {
    waitUntil: "networkidle2",
    timeout: 60000,
  });

  const result = await page.evaluate(
    async ({ appId, locationId }) => {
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

      const container = document.createElement("div");
      container.style.width = "320px";
      container.style.height = "120px";
      document.body.appendChild(container);

      try {
        const payments = await window.Square.payments(
          appId,
          locationId
        );
        const card = await payments.card();
        await card.attach(container);
        return {
          phase: "complete",
          appId,
          locationId,
          origin: window.location.origin,
        };
      } catch (error) {
        return {
          phase: "error",
          appId,
          locationId,
          origin: window.location.origin,
          error: error?.message || String(error),
        };
      }
    },
    { appId: APP_ID, locationId: LOCATION_ID }
  );

  await new Promise((resolve) => setTimeout(resolve, 5000));

  const indexHtml = await (
    await fetch(`${ORIGIN}/`)
  ).text();
  const jsMatch = indexHtml.match(
    /\/assets\/index-[^"]+\.js/
  );
  const jsPath = jsMatch?.[0] ?? "";
  const bundleText = jsPath
    ? await (await fetch(`${ORIGIN}${jsPath}`)).text()
    : "";

  console.log(
    JSON.stringify(
      {
        deployedBundle: {
          jsPath,
          applicationId: bundleText.includes(APP_ID),
          locationId: bundleText.includes(LOCATION_ID),
          productionSdkUrl: bundleText.includes(
            "https://web.squarecdn.com/v1/square.js"
          ),
        },
        squareInit: result,
        hydrateRequests,
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
}
