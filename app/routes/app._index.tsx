import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  List,
  InlineStack,
  Badge,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const settings = await prisma.lowStockSettings.findUnique({
    where: { shop: session.shop },
  });
  return json({ hasSettings: Boolean(settings) });
};

export default function Index() {
  const { hasSettings } = useLoaderData<typeof loader>();

  return (
    <Page>
      <TitleBar title="Low Stock Counter" />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <BlockStack gap="200">
                  <InlineStack gap="200" blockAlign="center">
                    <Text as="h2" variant="headingMd">
                      Turn "I'll think about it" into a sale
                    </Text>
                    <Badge tone={hasSettings ? "success" : "attention"}>
                      {hasSettings ? "Settings saved" : "Using defaults"}
                    </Badge>
                  </InlineStack>
                  <Text variant="bodyMd" as="p">
                    Low Stock Counter adds a block to your product pages that
                    shows each shopper the real stock left for the variant
                    they picked — "Only 3 left in stock" with a stock bar.
                    The number always comes from your real inventory, never
                    a made-up count. Free, with no limit on products.
                  </Text>
                </BlockStack>
                <BlockStack gap="200">
                  <Text as="h3" variant="headingMd">
                    Quick start
                  </Text>
                  <List type="number">
                    <List.Item>
                      Review your default display settings on the Low stock
                      settings page.
                    </List.Item>
                    <List.Item>
                      Go to Online Store → Themes → Customize and open a
                      Product template.
                    </List.Item>
                    <List.Item>
                      Add the "Low Stock Counter" block near the buy button
                      and save.
                    </List.Item>
                  </List>
                </BlockStack>
                <InlineStack gap="300">
                  <Button url="/app/low-stock" variant="primary">
                    Open low stock settings
                  </Button>
                </InlineStack>
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">
                  How it works
                </Text>
                <Text as="p" variant="bodyMd">
                  On a product page the widget reads the selected variant's
                  real inventory from Shopify's public product feed. When
                  stock is at or below your threshold it shows the low-stock
                  message with a stock bar; when stock runs out it shows
                  your out-of-stock message. It updates live when the
                  shopper picks another size or color.
                </Text>
                <Text as="p" variant="bodyMd">
                  The block stays hidden for products whose inventory is not
                  tracked — there is nothing honest to show there. Threshold,
                  messages and accent color can be adjusted per block in the
                  theme editor.
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
