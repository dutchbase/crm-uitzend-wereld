import { useNotify, useRedirect } from "ra-core";
import { Create } from "@/components/admin/create";
import { SimpleForm } from "@/components/admin/simple-form";

import { CandidateInputs } from "./CandidateInputs";

const CandidateCreate = () => {
  const notify = useNotify();
  const redirect = useRedirect();

  const onSuccess = (data: { id: string }) => {
    notify("Candidate created successfully", { type: "success" });
    redirect("show", "candidates", data.id);
  };

  return (
    <Create mutationOptions={{ onSuccess }} title="Add New Candidate">
      <SimpleForm>
        <CandidateInputs />
      </SimpleForm>
    </Create>
  );
};

export default CandidateCreate;
