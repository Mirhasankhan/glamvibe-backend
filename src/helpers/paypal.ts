import axios from "axios";
import config from "../config";

export const PAYPAL_API = "https://api-m.sandbox.paypal.com";

export async function getAccessToken() {
  const base64 = Buffer.from(
    `${config.paypal.client_id}:${config.paypal.client_secret}`
  ).toString("base64");

  const response = await axios.post(
    `${PAYPAL_API}/v1/oauth2/token`,
    "grant_type=client_credentials",
    {
      headers: {
        Authorization: `Basic ${base64}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }
  );

  return response.data.access_token;
}

export const createPaypalCheckout = async (fee: number) => {
  const token = await getAccessToken();
  const orderRes = await axios.post(
    `${PAYPAL_API}/v2/checkout/orders`,
    {
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: {
            currency_code: "USD",
            value: fee.toFixed(2),
          },
        },
      ],
      application_context: {
        return_url:
          "https://eze-ifenna-backend.vercel.app/payment-status/success",
        cancel_url:
          "https://eze-ifenna-backend.vercel.app/payment-status/cancel",
      },
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  return orderRes

  const approvalLink = orderRes.data.links.find(
    (link: any) => link.rel === "approve"
  )?.href;

  if (!approvalLink) {
    throw new Error(
      "Approval URL not generated. Payment creation may have failed."
    );
  }
};
