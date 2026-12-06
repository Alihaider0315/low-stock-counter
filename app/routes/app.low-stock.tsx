import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, useActionData, useLoaderData } from "@remix-run/react";
import {
  Page, Layout, Card, BlockStack, Text, TextField, Button, Banner, Checkbox, List,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { useState } from "react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

const DEFAULTS = {
  threshold: 5,
  lowMessage: "Only {count} left in stock — order soon",
  inStockMessage: "In stock",
  outOfStockMessage: "Currently out of stock",
  showProgressBar: true,
  showInStock: false,
  accentColor: "#008060",
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const saved = await prisma.lowStockSettings.findUnique({
    where: { shop: session.shop },
  });
  return json({ settings: saved ?? { shop: session.shop, ...DEFAULTS } });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const on = (name: string) => form.get(name) === "on";

  const threshold = parseInt(String(form.get("threshold") || "5"), 10);
  if (Number.isNaN(threshold) || threshold < 1 || threshold > 50) {
    return json(
      { ok: false, message: "Low stock threshold must be between 1 and 50." },
      { status: 400 },
    );
  }
  const message = (name: string, fallback: string) => {
    const value = String(form.get(name) || "").trim() || fallback;
    return value.length > 120 ? null : value;
  };
  const lowMessage = message("lowMessage", DEFAULTS.lowMessage);
  const inStockMessage = message("inStockMessage", DEFAULTS.inStockMessage);
  const outOfStockMessage = message("outOfStockMessage", DEFAULTS.outOfStockMessage);
  if (!lowMessage || !inStockMessage || !outOfStockMessage) {
    return json(
      { ok: false, message: "Messages must be 1–120 characters." },
      { status: 400 },
    );
  }
  if (!lowMessage.includes("{count}")) {
    return json(
      { ok: false, message: "Low stock message must contain {count} for the number left." },
      { status: 400 },
    );
  }
  const accentColor = String(form.get("accentColor") || "").trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(accentColor)) {
    return json(
      { ok: false, message: "Accent color must be a hex color like #008060." },
      { status: 400 },
    );
  }

  const data = {
    threshold,
    lowMessage,
    inStockMessage,
    outOfStockMessage,
    showProgressBar: on("showProgressBar"),
    showInStock: on("showInStock"),
    accentColor,
  };
  await prisma.lowStockSettings.upsert({
    where: { shop: session.shop },
    create: { shop: session.shop, ...data },
    update: data,
  });
  return json({ ok: true, message: "Low stock settings saved." });
};

export default function LowStockPage() {
  const { settings } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const [threshold, setThreshold] = useState(String(settings.threshold));
  const [lowMessage, setLowMessage] = useState(settings.lowMessage);
  const [inStockMessage, setInStockMessage] = useState(settings.inStockMessage);
  const [outOfStockMessage, setOutOfStockMessage] = useState(settings.outOfStockMessage);
  const [accentColor, setAccentColor] = useState(settings.accentColor);
  const [toggles, setToggles] = useState({
    showProgressBar: settings.showProgressBar,
    showInStock: settings.showInStock,
  });
  const toggle =
    (key: keyof typeof toggles) =>
    (checked: boolean) =>
      setToggles((g) => ({ ...g, [key]: checked }));

  return (
    <Page>
      <TitleBar title="Low stock settings" />
      <Layout>
        <Layout.Section>
          <BlockStack gap="400">
            {result && (
              <Banner tone={result.ok ? "success" : "critical"}>{result.message}</Banner>
            )}
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">Default display settings</Text>
                <Text as="p" tone="subdued">
                  These are your saved defaults. In the theme editor you can still
                  change them per block — the block settings always win on the
                  storefront.
                </Text>
                <Form method="post">
                  <BlockStack gap="300">
                    <TextField label="Low stock threshold (1–50)" type="number" value={threshold} onChange={setThreshold} name="threshold" helpText="The counter shows when the selected variant's stock is at or below this number." />
                    <TextField label="Low stock message (use {count} for the number left)" value={lowMessage} onChange={setLowMessage} name="lowMessage" autoComplete="off" />
                    <TextField label="In stock message" value={inStockMessage} onChange={setInStockMessage} name="inStockMessage" autoComplete="off" />
                    <TextField label="Out of stock message" value={outOfStockMessage} onChange={setOutOfStockMessage} name="outOfStockMessage" autoComplete="off" />
                    <Checkbox label="Show stock bar" name="showProgressBar" value="on" checked={toggles.showProgressBar} onChange={toggle("showProgressBar")} />
                    <Checkbox label="Show 'In stock' when stock is above the threshold" name="showInStock" value="on" checked={toggles.showInStock} onChange={toggle("showInStock")} />
                    <TextField label="Accent color (hex)" value={accentColor} onChange={setAccentColor} name="accentColor" placeholder="#008060" autoComplete="off" />
                    <Button submit variant="primary">Save settings</Button>
                  </BlockStack>
                </Form>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">How to add it to your store</Text>
                <List type="number">
                  <List.Item>Go to <b>Online Store → Themes → Customize</b>.</List.Item>
                  <List.Item>Open a <b>Product</b> template.</List.Item>
                  <List.Item>Click <b>Add block</b> and choose <b>Low Stock Counter</b>.</List.Item>
                  <List.Item>Place the block near the buy button, set the threshold and messages, then save.</List.Item>
                </List>
                <Text as="p" tone="subdued">
                  The counter shows the shopper the real stock left for the
                  variant they picked — never a made-up number. It stays
                  hidden for products whose inventory is not tracked, and it
                  updates live when the shopper picks another size or color.
                </Text>
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
