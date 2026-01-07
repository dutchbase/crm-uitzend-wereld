import * as React from "react";
import type { CandidateFull } from "../types/candidates";

const CandidateList = React.lazy(() => import("./CandidateList"));
const CandidateShow = React.lazy(() => import("./CandidateShow"));
const CandidateCreate = React.lazy(() => import("./CandidateCreate"));
const CandidateEdit = React.lazy(() => import("./CandidateEdit"));

export default {
  list: CandidateList,
  show: CandidateShow,
  create: CandidateCreate,
  edit: CandidateEdit,
  recordRepresentation: (record: CandidateFull) =>
    `${record?.first_name} ${record?.last_name}`,
};
