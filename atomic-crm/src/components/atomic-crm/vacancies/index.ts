import * as React from "react";
import type { Vacancy } from "../types/vacancies";

const VacancyList = React.lazy(() => import("./VacancyList"));
const VacancyShow = React.lazy(() => import("./VacancyShow"));
const VacancyCreate = React.lazy(() => import("./VacancyCreate"));
const VacancyEdit = React.lazy(() => import("./VacancyEdit"));

export default {
  list: VacancyList,
  show: VacancyShow,
  create: VacancyCreate,
  edit: VacancyEdit,
  recordRepresentation: (record: Vacancy) => record?.title,
};
