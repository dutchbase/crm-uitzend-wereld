import { supabaseDataProvider } from "ra-supabase-core";
import {
  withLifecycleCallbacks,
  type CreateParams,
  type DataProvider,
  type GetListParams,
  type Identifier,
  type UpdateParams,
} from "ra-core";

import type {
  Contact,
  ContactNote,
  Deal,
  DealNote,
  RAFile,
  Sale,
  SalesFormData,
  SignUpData,
} from "../../types";
import { getActivityLog } from "../commons/activity";
import { getCompanyAvatar } from "../commons/getCompanyAvatar";
import { getContactAvatar } from "../commons/getContactAvatar";
import { getIsInitialized } from "./authProvider";
import { supabase } from "./supabase";

if (import.meta.env.VITE_SUPABASE_URL === undefined) {
  throw new Error("Please set the VITE_SUPABASE_URL environment variable");
}
if (import.meta.env.VITE_SUPABASE_ANON_KEY === undefined) {
  throw new Error("Please set the VITE_SUPABASE_ANON_KEY environment variable");
}

const baseDataProvider = supabaseDataProvider({
  instanceUrl: import.meta.env.VITE_SUPABASE_URL,
  apiKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  supabaseClient: supabase,
  sortOrder: "asc,desc.nullslast" as any,
});

const processCompanyLogo = async (params: any) => {
  let logo = params.data.logo;

  if (typeof logo !== "object" || logo === null || !logo.src) {
    logo = await getCompanyAvatar(params.data);
  } else if (logo.rawFile instanceof File) {
    await uploadToBucket(logo);
  }

  return {
    ...params,
    data: {
      ...params.data,
      logo,
    },
  };
};

async function processContactAvatar(
  params: UpdateParams<Contact>,
): Promise<UpdateParams<Contact>>;

async function processContactAvatar(
  params: CreateParams<Contact>,
): Promise<CreateParams<Contact>>;

async function processContactAvatar(
  params: CreateParams<Contact> | UpdateParams<Contact>,
): Promise<CreateParams<Contact> | UpdateParams<Contact>> {
  const { data } = params;
  if (data.avatar?.src || !data.email_jsonb || !data.email_jsonb.length) {
    return params;
  }
  const avatarUrl = await getContactAvatar(data);

  // Clone the data and modify the clone
  const newData = { ...data, avatar: { src: avatarUrl || undefined } };

  return { ...params, data: newData };
}

const dataProviderWithCustomMethods = {
  ...baseDataProvider,
  async getList(resource: string, params: GetListParams) {
    if (resource === "companies") {
      return baseDataProvider.getList("companies_summary", params);
    }
    if (resource === "contacts") {
      return baseDataProvider.getList("contacts_summary", params);
    }
    // Use candidates_full view for richer data
    if (resource === "candidates") {
      const response = await baseDataProvider.getList("candidates_full", params);
      // Ensure branch_ids and profession_ids are always arrays (never null)
      if (response.data && Array.isArray(response.data)) {
        return {
          ...response,
          data: response.data.map((record) => ({
            ...record,
            branch_ids: Array.isArray(record.branch_ids) ? record.branch_ids : [],
            profession_ids: Array.isArray(record.profession_ids)
              ? record.profession_ids
              : [],
          })),
        };
      }
      return response;
    }

    return baseDataProvider.getList(resource, params);
  },
  async getOne(resource: string, params: any) {
    if (resource === "companies") {
      return baseDataProvider.getOne("companies_summary", params);
    }
    if (resource === "contacts") {
      return baseDataProvider.getOne("contacts_summary", params);
    }
    // Use candidates_full view for richer data
    if (resource === "candidates") {
      const response = await baseDataProvider.getOne("candidates_full", params);
      // Ensure branch_ids and profession_ids are always arrays (never null)
      // This is needed because the form components expect arrays
      if (response.data) {
        return {
          ...response,
          data: {
            ...response.data,
            branch_ids: Array.isArray(response.data.branch_ids)
              ? response.data.branch_ids
              : [],
            profession_ids: Array.isArray(response.data.profession_ids)
              ? response.data.profession_ids
              : [],
          },
        };
      }
      return response;
    }

    return baseDataProvider.getOne(resource, params);
  },
  async update(resource: string, params: UpdateParams) {
    // Ensure candidates updates go to the candidates table, not candidates_full view
    if (resource === "candidates") {
      // Note: beforeUpdate lifecycle callback has already extracted branch_ids/profession_ids
      // and stored them in params.meta. We need to preserve this meta so afterUpdate can access it.
      // The data in params.data has already been cleaned by beforeUpdate.
      console.log("update method - params.data keys:", Object.keys(params.data || {}));
      console.log("update method - params.meta:", params.meta);
      console.log("update method - params.id:", params.id);
      
      // Capture meta before calling base provider
      // This will be attached to the response so afterUpdate can access it
      const meta = params.meta;
      
      // Call base provider - beforeUpdate has already handled the data cleaning
      const response = await baseDataProvider.update("candidates", params);
      
      // Attach meta to response so afterUpdate can access it
      // React Admin's withLifecycleCallbacks doesn't pass modified params to afterUpdate,
      // so we need to store the meta in the response object
      if (meta) {
        // Store in response.meta (if response supports it)
        (response as any).meta = meta;
        // Also store in response.data._meta as a backup
        if (response.data) {
          response.data = {
            ...response.data,
            _meta: meta,
          };
        }
        console.log("update method - attached meta to response:", meta);
      }
      
      return response;
    }
    return baseDataProvider.update(resource, params);
  },
  async create(resource: string, params: CreateParams) {
    // Ensure candidates creates go to the candidates table
    if (resource === "candidates") {
      // Note: beforeCreate lifecycle callback has already extracted branch_ids/profession_ids
      // and stored them in params.meta. We need to preserve this meta so afterCreate can access it.
      // The data in params.data has already been cleaned by beforeCreate.
      console.log("create method - params.data keys:", Object.keys(params.data || {}));
      console.log("create method - params.meta:", params.meta);
      
      // Capture meta before calling base provider
      // This will be attached to the response so afterCreate can access it
      const meta = params.meta;
      
      // Call base provider - beforeCreate has already handled the data cleaning
      const response = await baseDataProvider.create("candidates", params);
      
      // Attach meta to response so afterCreate can access it
      // React Admin's withLifecycleCallbacks doesn't pass modified params to afterCreate,
      // so we need to store the meta in the response object
      if (meta) {
        // Store in response.meta (if response supports it)
        (response as any).meta = meta;
        // Also store in response.data._meta as a backup
        if (response.data) {
          response.data = {
            ...response.data,
            _meta: meta,
          };
        }
        console.log("create method - attached meta to response:", meta);
      }
      
      return response;
    }
    return baseDataProvider.create(resource, params);
  },
  // Get CRM activities for a specific entity
  async getCrmActivities(entityType: string, entityId: Identifier) {
    const { data, error } = await supabase
      .from("crm_activities")
      .select("*")
      .eq("entity_type", entityType)
      .eq("entity_id", entityId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("getCrmActivities.error", error);
      throw new Error("Failed to load activities");
    }

    return data || [];
  },
  // Create a CRM activity
  async createCrmActivity(activity: {
    entity_type: string;
    entity_id: string;
    activity_type: string;
    summary: string;
    description?: string;
    metadata?: Record<string, unknown>;
  }) {
    const { data: session } = await supabase.auth.getSession();
    const userId = session?.session?.user?.id;

    const { data, error } = await supabase
      .from("crm_activities")
      .insert({
        ...activity,
        created_by: userId,
      })
      .select()
      .single();

    if (error) {
      console.error("createCrmActivity.error", error);
      throw new Error("Failed to create activity");
    }

    return data;
  },
  // Get pending unlock requests for internal users
  async getUnlockRequests() {
    const { data, error } = await supabase
      .from("candidate_visibility")
      .select(
        `
        *,
        candidate:candidates(id, first_name, last_name),
        company:crm_companies(id, name)
      `,
      )
      .eq("visibility_level", "redacted")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("getUnlockRequests.error", error);
      throw new Error("Failed to load unlock requests");
    }

    return data || [];
  },
  // Approve an unlock request
  async approveUnlock(visibilityId: string, reason: string) {
    const { data: session } = await supabase.auth.getSession();
    const userId = session?.session?.user?.id;

    const { data, error } = await supabase
      .from("candidate_visibility")
      .update({
        visibility_level: "shared",
        unlocked_at: new Date().toISOString(),
        unlocked_by: userId,
        unlock_reason: reason,
      })
      .eq("id", visibilityId)
      .select()
      .single();

    if (error) {
      console.error("approveUnlock.error", error);
      throw new Error("Failed to approve unlock");
    }

    return data;
  },
  // Request unlock (for agency users)
  async requestUnlock(candidateId: string, companyId: string) {
    // Check if visibility record already exists
    const { data: existing } = await supabase
      .from("candidate_visibility")
      .select("id")
      .eq("candidate_id", candidateId)
      .eq("company_id", companyId)
      .single();

    if (existing) {
      // Already exists, no need to create
      return existing;
    }

    const { data, error } = await supabase
      .from("candidate_visibility")
      .insert({
        candidate_id: candidateId,
        company_id: companyId,
        visibility_level: "redacted",
      })
      .select()
      .single();

    if (error) {
      console.error("requestUnlock.error", error);
      throw new Error("Failed to request unlock");
    }

    return data;
  },

  async signUp({ email, password, first_name, last_name }: SignUpData) {
    const response = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name,
          last_name,
        },
      },
    });

    if (!response.data?.user || response.error) {
      console.error("signUp.error", response.error);
      throw new Error("Failed to create account");
    }

    // Update the is initialized cache
    getIsInitialized._is_initialized_cache = true;

    return {
      id: response.data.user.id,
      email,
      password,
    };
  },
  async salesCreate(body: SalesFormData) {
    // Step 1: Call getUser() first - this makes a network request and auto-refreshes expired tokens
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) {
      console.error("salesCreate: No valid user - user not logged in", userError);
      throw new Error("Not authenticated");
    }

    // Step 2: Get the (now refreshed) session to get the access token
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.access_token) {
      console.error("salesCreate: No valid session after getUser()");
      throw new Error("Not authenticated");
    }

    // Debug: Log token info (first 20 chars only for security)
    console.log("salesCreate: Token info", {
      hasToken: !!sessionData.session.access_token,
      tokenLength: sessionData.session.access_token.length,
      tokenPreview: sessionData.session.access_token.substring(0, 20) + "...",
      expiresAt: sessionData.session.expires_at,
      userId: userData.user.id,
    });

    // Use direct fetch to ensure proper Authorization header is sent
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/users`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${sessionData.session.access_token}`,
          "apikey": import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      // Try to parse error message from response
      try {
        const errorBody = await response.json();
        console.error("salesCreate.error", errorBody);
        throw new Error(errorBody?.message || "Failed to create account manager");
      } catch (parseError) {
        console.error("salesCreate.error (could not parse body)", response.status, response.statusText);
        throw new Error(`Failed to create account manager: ${response.status} ${response.statusText}`);
      }
    }

    const result = await response.json();
    return result.data as Sale;
  },
  async salesUpdate(
    id: Identifier,
    data: Partial<Omit<SalesFormData, "password">>,
  ) {
    const { email, first_name, last_name, administrator, avatar, disabled } =
      data;

    // Step 1: Call getUser() first - this makes a network request and auto-refreshes expired tokens
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) {
      console.error("salesUpdate: No valid user - user not logged in", userError);
      throw new Error("Not authenticated");
    }

    // Step 2: Get the (now refreshed) session to get the access token
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.access_token) {
      console.error("salesUpdate: No valid session after getUser()");
      throw new Error("Not authenticated");
    }

    // Debug: Log token info (first 20 chars only for security)
    console.log("salesUpdate: Token info", {
      hasToken: !!sessionData.session.access_token,
      tokenLength: sessionData.session.access_token.length,
      tokenPreview: sessionData.session.access_token.substring(0, 20) + "...",
      expiresAt: sessionData.session.expires_at,
      userId: userData.user.id,
    });

    // Use direct fetch to ensure proper Authorization header is sent
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/users`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${sessionData.session.access_token}`,
          "apikey": import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          sales_id: id,
          email,
          first_name,
          last_name,
          administrator,
          disabled,
          avatar,
        }),
      }
    );

    if (!response.ok) {
      // Try to parse error message from response
      try {
        const errorBody = await response.json();
        console.error("salesUpdate.error", errorBody);
        throw new Error(errorBody?.message || "Failed to update account manager");
      } catch (parseError) {
        console.error("salesUpdate.error (could not parse body)", response.status, response.statusText);
        throw new Error(`Failed to update account manager: ${response.status} ${response.statusText}`);
      }
    }

    return data;
  },
  async updatePassword(id: Identifier) {
    const { data: passwordUpdated, error } =
      await supabase.functions.invoke<boolean>("updatePassword", {
        method: "PATCH",
        body: {
          sales_id: id,
        },
      });

    if (!passwordUpdated || error) {
      console.error("passwordUpdate.error", error);
      throw new Error("Failed to update password");
    }

    return passwordUpdated;
  },
  async unarchiveDeal(deal: Deal) {
    // get all deals where stage is the same as the deal to unarchive
    const { data: deals } = await baseDataProvider.getList<Deal>("deals", {
      filter: { stage: deal.stage },
      pagination: { page: 1, perPage: 1000 },
      sort: { field: "index", order: "ASC" },
    });

    // set index for each deal starting from 1, if the deal to unarchive is found, set its index to the last one
    const updatedDeals = deals.map((d, index) => ({
      ...d,
      index: d.id === deal.id ? 0 : index + 1,
      archived_at: d.id === deal.id ? null : d.archived_at,
    }));

    return await Promise.all(
      updatedDeals.map((updatedDeal) =>
        baseDataProvider.update("deals", {
          id: updatedDeal.id,
          data: updatedDeal,
          previousData: deals.find((d) => d.id === updatedDeal.id),
        }),
      ),
    );
  },
  async getActivityLog(companyId?: Identifier) {
    return getActivityLog(baseDataProvider, companyId);
  },
  async isInitialized() {
    return getIsInitialized();
  },
  async mergeContacts(sourceId: Identifier, targetId: Identifier) {
    const { data, error } = await supabase.functions.invoke("mergeContacts", {
      method: "POST",
      body: { loserId: sourceId, winnerId: targetId },
    });

    if (error) {
      console.error("mergeContacts.error", error);
      throw new Error("Failed to merge contacts");
    }

    return data;
  },
} satisfies DataProvider;

export type CrmDataProvider = typeof dataProviderWithCustomMethods;

export const dataProvider = withLifecycleCallbacks(
  dataProviderWithCustomMethods,
  [
    {
      resource: "contactNotes",
      beforeSave: async (data: ContactNote, _, __) => {
        if (data.attachments) {
          for (const fi of data.attachments) {
            await uploadToBucket(fi);
          }
        }
        return data;
      },
    },
    {
      resource: "dealNotes",
      beforeSave: async (data: DealNote, _, __) => {
        if (data.attachments) {
          for (const fi of data.attachments) {
            await uploadToBucket(fi);
          }
        }
        return data;
      },
    },
    {
      resource: "sales",
      beforeSave: async (data: Sale, _, __) => {
        if (data.avatar) {
          await uploadToBucket(data.avatar);
        }
        return data;
      },
    },
    {
      resource: "contacts",
      beforeCreate: async (params) => {
        return processContactAvatar(params);
      },
      beforeUpdate: async (params) => {
        return processContactAvatar(params);
      },
      beforeGetList: async (params) => {
        return applyFullTextSearch([
          "first_name",
          "last_name",
          "company_name",
          "title",
          "email",
          "phone",
          "background",
        ])(params);
      },
    },
    {
      resource: "companies",
      beforeGetList: async (params) => {
        return applyFullTextSearch([
          "name",
          "phone_number",
          "website",
          "zipcode",
          "city",
          "stateAbbr",
        ])(params);
      },
      beforeCreate: async (params) => {
        const createParams = await processCompanyLogo(params);

        return {
          ...createParams,
          data: {
            ...createParams.data,
            created_at: new Date().toISOString(),
          },
        };
      },
      beforeUpdate: async (params) => {
        return await processCompanyLogo(params);
      },
    },
    {
      resource: "contacts_summary",
      beforeGetList: async (params) => {
        return applyFullTextSearch(["first_name", "last_name"])(params);
      },
    },
    {
      resource: "deals",
      beforeGetList: async (params) => {
        return applyFullTextSearch(["name", "type", "description"])(params);
      },
    },
    // Candidates resource lifecycle callbacks
    {
      resource: "candidates",
      beforeGetList: async (params) => {
        // Apply full-text search on candidate name fields
        return applyFullTextSearch(["first_name", "last_name"])(params);
      },
      beforeCreate: async (params) => {
        // Extract branch_ids and profession_ids for junction table sync
        const { branch_ids, profession_ids, ...candidateData } = params.data;
        
        console.log("beforeCreate candidates - branch_ids:", branch_ids, "profession_ids:", profession_ids);
        
        // Ensure required fields are set
        const data = {
          ...candidateData,
          is_active: candidateData.is_active ?? true,
          availability: candidateData.availability ?? "unknown",
        };

        return {
          ...params,
          data,
          meta: {
            ...params.meta,
            branch_ids: Array.isArray(branch_ids) ? branch_ids : [],
            profession_ids: Array.isArray(profession_ids) ? profession_ids : [],
          },
        };
      },
      afterCreate: async (response, params) => {
        // Sync junction tables after candidate creation
        // Get values from response.meta (set by create method) or response.data._meta
        // React Admin's withLifecycleCallbacks doesn't pass modified params to afterCreate,
        // so we read from the response object where we stored the meta
        const meta = (response as any).meta || response.data?._meta || params.meta;
        const branchIds = meta?.branch_ids as string[] | undefined;
        const professionIds = meta?.profession_ids as string[] | undefined;
        const candidateId = response.data.id;

        console.log("afterCreate candidates - candidateId:", candidateId);
        console.log("afterCreate candidates - branchIds:", branchIds, "length:", branchIds?.length);
        console.log("afterCreate candidates - professionIds:", professionIds, "length:", professionIds?.length);
        console.log("afterCreate candidates - meta source:", {
          fromResponseMeta: !!(response as any).meta,
          fromResponseDataMeta: !!response.data?._meta,
          fromParamsMeta: !!params.meta,
          fullMeta: meta,
        });

        try {
          if (branchIds && branchIds.length > 0) {
            const insertBranchesResult = await supabase.from("candidate_branches").insert(
              branchIds.map((branchId) => ({
                candidate_id: candidateId,
                branch_id: branchId,
              }))
            );
            
            if (insertBranchesResult.error) {
              console.error("Error inserting candidate_branches:", insertBranchesResult.error);
            } else {
              console.log("Successfully inserted", branchIds.length, "branch records");
            }
          }

          if (professionIds && professionIds.length > 0) {
            const insertProfessionsResult = await supabase.from("candidate_professions").insert(
              professionIds.map((professionId) => ({
                candidate_id: candidateId,
                profession_id: professionId,
              }))
            );
            
            if (insertProfessionsResult.error) {
              console.error("Error inserting candidate_professions:", insertProfessionsResult.error);
            } else {
              console.log("Successfully inserted", professionIds.length, "profession records");
            }
          }
        } catch (error) {
          console.error("Error in afterCreate junction table sync:", error);
          // Don't throw - allow the main create to succeed even if junction sync fails
        }

        return response;
      },
      beforeUpdate: async (params) => {
        // Extract branch_ids and profession_ids for junction table sync
        // These values come from the form submission
        const { branch_ids, profession_ids, ...candidateData } = params.data;
        
        // Ensure they're arrays and store in meta for afterUpdate
        const branchIds = Array.isArray(branch_ids) ? branch_ids : [];
        const professionIds = Array.isArray(profession_ids) ? profession_ids : [];
        
        console.log("beforeUpdate candidates - branch_ids:", branchIds, "profession_ids:", professionIds);
        console.log("beforeUpdate candidates - params.id:", params.id);
        console.log("beforeUpdate candidates - full params.data keys:", Object.keys(params.data));
        
        return {
          ...params,
          data: candidateData,
          meta: {
            ...params.meta,
            branch_ids: branchIds,
            profession_ids: professionIds,
            // Preserve the candidate ID in meta as well
            candidate_id: params.id,
          },
        };
      },
      afterUpdate: async (response, params) => {
        // Sync junction tables after candidate update
        // Get values from response.meta (set by update method) or response.data._meta
        // React Admin's withLifecycleCallbacks doesn't pass modified params to afterUpdate,
        // so we read from the response object where we stored the meta
        const meta = (response as any).meta || response.data?._meta || params.meta;
        const candidateId = response.data?.id || params.id || meta?.candidate_id;
        const branchIds = meta?.branch_ids as string[] | undefined;
        const professionIds = meta?.profession_ids as string[] | undefined;

        console.log("afterUpdate candidates - candidateId:", candidateId);
        console.log("afterUpdate candidates - params.id:", params.id);
        console.log("afterUpdate candidates - response.data.id:", response.data?.id);
        console.log("afterUpdate candidates - branchIds:", branchIds, "length:", branchIds?.length);
        console.log("afterUpdate candidates - professionIds:", professionIds, "length:", professionIds?.length);
        console.log("afterUpdate candidates - meta source:", {
          fromResponseMeta: !!(response as any).meta,
          fromResponseDataMeta: !!response.data?._meta,
          fromParamsMeta: !!params.meta,
          fullMeta: meta,
        });
        
        if (!candidateId) {
          console.error("afterUpdate candidates - No candidate ID found! Cannot sync junction tables.");
          return response;
        }
        
        // Use candidateId directly (already resolved from response.data.id or fallbacks)
        const finalCandidateId = candidateId;

        try {
          // Delete existing junction table records
          const deleteBranchesResult = await supabase
            .from("candidate_branches")
            .delete()
            .eq("candidate_id", finalCandidateId);
          
          if (deleteBranchesResult.error) {
            console.error("Error deleting candidate_branches:", deleteBranchesResult.error);
          }

          const deleteProfessionsResult = await supabase
            .from("candidate_professions")
            .delete()
            .eq("candidate_id", finalCandidateId);
          
          if (deleteProfessionsResult.error) {
            console.error("Error deleting candidate_professions:", deleteProfessionsResult.error);
          }

          // Insert new records
          if (branchIds && Array.isArray(branchIds) && branchIds.length > 0) {
            const insertBranchesResult = await supabase.from("candidate_branches").insert(
              branchIds.map((branchId) => ({
                candidate_id: finalCandidateId,
                branch_id: branchId,
              }))
            );
            
            if (insertBranchesResult.error) {
              console.error("Error inserting candidate_branches:", insertBranchesResult.error);
            } else {
              console.log("Successfully inserted", branchIds.length, "branch records");
            }
          } else {
            console.log("afterUpdate candidates - No branchIds to insert (empty or undefined)");
          }

          if (professionIds && Array.isArray(professionIds) && professionIds.length > 0) {
            const insertProfessionsResult = await supabase.from("candidate_professions").insert(
              professionIds.map((professionId) => ({
                candidate_id: finalCandidateId,
                profession_id: professionId,
              }))
            );
            
            if (insertProfessionsResult.error) {
              console.error("Error inserting candidate_professions:", insertProfessionsResult.error);
            } else {
              console.log("Successfully inserted", professionIds.length, "profession records");
            }
          } else {
            console.log("afterUpdate candidates - No professionIds to insert (empty or undefined)");
          }
        } catch (error) {
          console.error("Error in afterUpdate junction table sync:", error);
          // Don't throw - allow the main update to succeed even if junction sync fails
          // The error is logged for debugging
        }

        return response;
      },
    },
    // Candidates full view (for getList/getOne routing)
    {
      resource: "candidates_full",
      beforeGetList: async (params) => {
        return applyFullTextSearch(["first_name", "last_name"])(params);
      },
      afterGetOne: async (response) => {
        // Ensure branch_ids and profession_ids are always arrays (never null)
        // This is needed because the form components expect arrays
        if (response.data) {
          return {
            ...response,
            data: {
              ...response.data,
              branch_ids: Array.isArray(response.data.branch_ids)
                ? response.data.branch_ids
                : [],
              profession_ids: Array.isArray(response.data.profession_ids)
                ? response.data.profession_ids
                : [],
            },
          };
        }
        return response;
      },
      afterGetList: async (response) => {
        // Ensure branch_ids and profession_ids are always arrays for list view too
        if (response.data && Array.isArray(response.data)) {
          return {
            ...response,
            data: response.data.map((record) => ({
              ...record,
              branch_ids: Array.isArray(record.branch_ids) ? record.branch_ids : [],
              profession_ids: Array.isArray(record.profession_ids)
                ? record.profession_ids
                : [],
            })),
          };
        }
        return response;
      },
    },
    // Vacancies resource lifecycle callbacks
    {
      resource: "vacancies",
      beforeGetList: async (params) => {
        return applyFullTextSearch(["title", "description"])(params);
      },
      beforeCreate: async (params) => {
        return {
          ...params,
          data: {
            ...params.data,
            status: params.data.status ?? "open",
            required_count: params.data.required_count ?? 1,
            is_remote: params.data.is_remote ?? false,
          },
        };
      },
    },
    // CRM companies lifecycle callbacks
    {
      resource: "crm_companies",
      beforeGetList: async (params) => {
        return applyFullTextSearch(["name"])(params);
      },
    },
    // Taxonomy tables
    {
      resource: "branches",
      beforeGetList: async (params) => {
        return applyFullTextSearch(["name"])(params);
      },
    },
    {
      resource: "professions",
      beforeGetList: async (params) => {
        return applyFullTextSearch(["name"])(params);
      },
    },
    {
      resource: "candidate_statuses",
      beforeGetList: async (params) => {
        return applyFullTextSearch(["name"])(params);
      },
    },
    // User roles lifecycle callback - transforms response to add 'id' field
    // The user_roles table uses 'user_id' as primary key, but React Admin requires 'id'
    {
      resource: "user_roles",
      afterGetList: async (response) => {
        // Transform response to add 'id' field that maps to 'user_id'
        // React Admin requires 'id' field for validation
        if (response.data && Array.isArray(response.data)) {
          return {
            ...response,
            data: response.data.map((record: any) => ({
              ...record,
              id: record.user_id, // Add id field for React Admin validation
            })),
          };
        }
        return response;
      },
    },
  ],
);

const applyFullTextSearch = (columns: string[]) => (params: GetListParams) => {
  if (!params.filter?.q) {
    return params;
  }
  const { q, ...filter } = params.filter;
  return {
    ...params,
    filter: {
      ...filter,
      "@or": columns.reduce((acc, column) => {
        if (column === "email")
          return {
            ...acc,
            [`email_fts@ilike`]: q,
          };
        if (column === "phone")
          return {
            ...acc,
            [`phone_fts@ilike`]: q,
          };
        else
          return {
            ...acc,
            [`${column}@ilike`]: q,
          };
      }, {}),
    },
  };
};

const uploadToBucket = async (fi: RAFile) => {
  if (!fi.src.startsWith("blob:") && !fi.src.startsWith("data:")) {
    // Sign URL check if path exists in the bucket
    if (fi.path) {
      const { error } = await supabase.storage
        .from("attachments")
        .createSignedUrl(fi.path, 60);

      if (!error) {
        return;
      }
    }
  }

  const dataContent = fi.src
    ? await fetch(fi.src).then((res) => res.blob())
    : fi.rawFile;

  const file = fi.rawFile;
  const fileExt = file.name.split(".").pop();
  const fileName = `${Math.random()}.${fileExt}`;
  const filePath = `${fileName}`;
  const { error: uploadError } = await supabase.storage
    .from("attachments")
    .upload(filePath, dataContent);

  if (uploadError) {
    console.error("uploadError", uploadError);
    throw new Error("Failed to upload attachment");
  }

  const { data } = supabase.storage.from("attachments").getPublicUrl(filePath);

  fi.path = filePath;
  fi.src = data.publicUrl;

  // save MIME type
  const mimeType = file.type;
  fi.type = mimeType;

  return fi;
};
