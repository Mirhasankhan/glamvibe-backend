export const paymentSuccess = (token:string) => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Payment Successful</title>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" />
        <style>
          body {
            font-family: Arial, sans-serif;
            text-align: center;
            margin-top: 100px;
          }
          .success {
            color: green;
          }
          h1 {
            margin-bottom: 10px;
          }
          p {
            margin-top: 8px;
          }
        </style>
      </head>
      <body>
        <div class="success">
          <h1>✅</h1>
          <h1>Your payment has been received</h1>
          <p>Thank you for your payment! Your booking has been confirmed.</p>
          <p>Stay tuned for further updates.</p>
        </div>

      <script>
  // Fire the capture-payment API using POST with orderId in URL
  fetch('https://glamvibe-backend.vercel.app/api/v1/booking/capture-payment/${token}', {
    method: 'POST'
  })
  .then(res => res.json())
  .then(data => console.log("Capture result:", data))
  .catch(err => console.error("Capture error:", err));
</script>
      </body>
    </html>
  `;
};