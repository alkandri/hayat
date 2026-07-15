const { GoogleGenerativeAI } = require("@google/generative-ai");

async function run() {
  try {
    const key = "AQ.Ab8RN6lTvvP_PTM_aaRdNI8Gt7lFsTNycRSrXFuP4OtTFlp-lA";
    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent("Hello");
    console.log("Success:", result.response.text());
  } catch (error) {
    console.error("Error:", error.message);
  }
}

run();
