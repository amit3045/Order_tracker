import { setup } from "./routes";
const { app } = setup("papertrail.sqlite");
app.listen(4000, "127.0.0.1", () => {
  console.log("API http://127.0.0.1:4000/");
});
