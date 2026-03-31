import { combineReducers } from "redux";
import auth from "./Auth";
import theme from "./Theme";
import company from "./Company";
import user from "./User";
import project from "./project";
import userManagement from "./userManagement";
import analytics from "./Analytics";

export default combineReducers({
  auth,
  theme,
  company,
  user,
  userManagement,
  project,
  analytics,
});
