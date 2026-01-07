import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { corsHeaders, createErrorResponse } from "../_shared/utils.ts";
import { verifyJWT, decodeJWTPayload } from "../_shared/jwt.ts";

// Valid roles that can be assigned to users
const VALID_ROLES = ['admin', 'internal_recruiter', 'call_agent', 'agency_user', 'read_only'];

/**
 * Check if the current user has admin privileges.
 * First checks the user_roles table, then falls back to the legacy administrator flag.
 */
async function isCurrentUserAdmin(userId: string): Promise<boolean> {
  // Check user_roles table first (new system)
  const { data: userRole } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .single();
  
  if (userRole?.role === "admin") {
    return true;
  }
  
  // Fallback to legacy administrator flag in sales table
  const { data: sale } = await supabaseAdmin
    .from("sales")
    .select("administrator")
    .eq("user_id", userId)
    .single();
  
  return sale?.administrator ?? false;
}

async function updateSaleDisabled(user_id: string, disabled: boolean) {
  return await supabaseAdmin
    .from("sales")
    .update({ disabled: disabled ?? false })
    .eq("user_id", user_id);
}

async function updateSaleAdministrator(
  user_id: string,
  administrator: boolean,
) {
  const { data: sales, error: salesError } = await supabaseAdmin
    .from("sales")
    .update({ administrator })
    .eq("user_id", user_id)
    .select("*");

  if (!sales?.length || salesError) {
    console.error("Error updating user:", salesError);
    throw salesError ?? new Error("Failed to update sale");
  }
  return sales.at(0);
}

async function updateSaleAvatar(user_id: string, avatar: string) {
  const { data: sales, error: salesError } = await supabaseAdmin
    .from("sales")
    .update({ avatar })
    .eq("user_id", user_id)
    .select("*");

  if (!sales?.length || salesError) {
    console.error("Error updating user:", salesError);
    throw salesError ?? new Error("Failed to update sale");
  }
  return sales.at(0);
}

async function inviteUser(req: Request, currentUserSale: any) {
  const { 
    email, 
    password, 
    first_name, 
    last_name, 
    disabled, 
    administrator,
    role,       // New: role from user_roles
    company_id  // New: company_id for agency_user role
  } = await req.json();

  // Check admin using new helper (checks user_roles first, then falls back to administrator flag)
  const isAdmin = await isCurrentUserAdmin(currentUserSale.user_id);
  if (!isAdmin) {
    return createErrorResponse(401, "Not Authorized");
  }

  // Determine the role to assign (use provided role, or derive from administrator flag for backward compatibility)
  const selectedRole = role || (administrator ? 'admin' : 'internal_recruiter');
  
  // Validate the role
  if (!VALID_ROLES.includes(selectedRole)) {
    return createErrorResponse(400, `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`);
  }

  // Validate company_id is required for agency_user role
  if (selectedRole === 'agency_user' && !company_id) {
    return createErrorResponse(400, "company_id is required for agency_user role");
  }

  // If company_id is provided, verify it exists in public.companies table
  if (company_id) {
    const { data: company, error: companyError } = await supabaseAdmin
      .from("companies")
      .select("id")
      .eq("id", company_id)
      .single();
    
    if (companyError || !company) {
      return createErrorResponse(400, "Invalid company_id: company not found");
    }
  }

  const { data, error: userError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    user_metadata: { first_name, last_name },
  });

  const { error: emailError } =
    await supabaseAdmin.auth.admin.inviteUserByEmail(email);

  if (!data?.user || userError) {
    console.error(`Error inviting user: user_error=${userError}`);
    return createErrorResponse(500, "Internal Server Error");
  }

  if (!data?.user || userError || emailError) {
    console.error(`Error inviting user, email_error=${emailError}`);
    return createErrorResponse(500, "Failed to send invitation mail");
  }

  try {
    await updateSaleDisabled(data.user.id, disabled);
    
    // Set administrator flag based on role (for backward compatibility)
    const isAdminRole = selectedRole === 'admin';
    const sale = await updateSaleAdministrator(data.user.id, isAdminRole);

    // Create user_roles record for the new user
    // Note: user_roles.company_id references crm_companies (UUID), not companies (bigint)
    // So we keep it null here; the company link is via companies.sales_id
    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .insert({
        user_id: data.user.id,
        role: selectedRole,
        company_id: null,
      });

    if (roleError) {
      console.error("Error creating user role:", roleError);
      // Don't fail the request, but log the error - the user is created, just without explicit role
    }

    // If a company_id was provided, link the new user to that company
    // by setting companies.sales_id to the new sale.id
    if (company_id && sale?.id) {
      const { error: companyLinkError } = await supabaseAdmin
        .from("companies")
        .update({ sales_id: sale.id })
        .eq("id", company_id);
      
      if (companyLinkError) {
        console.error("Error linking company to sale:", companyLinkError);
        // Don't fail the request - user is created, just company link failed
      }
    }

    return new Response(
      JSON.stringify({
        data: sale,
      }),
      {
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  } catch (e) {
    console.error("Error patching sale:", e);
    return createErrorResponse(500, "Internal Server Error");
  }
}

async function patchUser(req: Request, currentUserSale: any) {
  const {
    sales_id,
    email,
    first_name,
    last_name,
    avatar,
    administrator,
    disabled,
  } = await req.json();
  const { data: sale } = await supabaseAdmin
    .from("sales")
    .select("*")
    .eq("id", sales_id)
    .single();

  if (!sale) {
    return createErrorResponse(404, "Not Found");
  }

  // Check if current user is admin using new helper
  const isAdmin = await isCurrentUserAdmin(currentUserSale.user_id);

  // Users can only update their own profile unless they are an administrator
  if (!isAdmin && currentUserSale.id !== sale.id) {
    return createErrorResponse(401, "Not Authorized");
  }

  const { data, error: userError } =
    await supabaseAdmin.auth.admin.updateUserById(sale.user_id, {
      email,
      ban_duration: disabled ? "87600h" : "none",
      user_metadata: { first_name, last_name },
    });

  if (!data?.user || userError) {
    console.error("Error patching user:", userError);
    return createErrorResponse(500, "Internal Server Error");
  }

  if (avatar) {
    await updateSaleAvatar(data.user.id, avatar);
  }

  // Only administrators can update the administrator and disabled status
  if (!isAdmin) {
    const { data: new_sale } = await supabaseAdmin
      .from("sales")
      .select("*")
      .eq("id", sales_id)
      .single();
    return new Response(
      JSON.stringify({
        data: new_sale,
      }),
      {
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      },
    );
  }

  try {
    await updateSaleDisabled(data.user.id, disabled);
    const sale = await updateSaleAdministrator(data.user.id, administrator);
    return new Response(
      JSON.stringify({
        data: sale,
      }),
      {
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      },
    );
  } catch (e) {
    console.error("Error patching sale:", e);
    return createErrorResponse(500, "Internal Server Error");
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    });
  }

  const authHeader = req.headers.get("Authorization");
  console.log("Auth header present:", !!authHeader);
  
  if (!authHeader) {
    console.error("No Authorization header provided");
    return createErrorResponse(401, "Unauthorized - No auth header");
  }

  // Log token preview for debugging (first 30 chars only)
  const tokenPreview = authHeader.substring(0, 30) + "...";
  console.log("Token preview:", tokenPreview);

  // Debug: decode JWT without verification to see payload (for troubleshooting)
  const decodedPayload = decodeJWTPayload(authHeader);
  console.log("JWT payload (decoded, not verified):", {
    sub: decodedPayload?.sub,
    role: decodedPayload?.role,
    exp: decodedPayload?.exp,
    aud: decodedPayload?.aud,
  });

  // Verify JWT directly using SUPABASE_JWT_SECRET (no external API call)
  const userId = await verifyJWT(authHeader);
  
  console.log("JWT verification result:", {
    success: !!userId,
    userId: userId || "null",
  });
  
  if (!userId) {
    console.error("JWT verification failed - invalid token");
    return createErrorResponse(401, "Unauthorized - Invalid JWT");
  }
  
  console.log("Authenticated user_id:", userId);
  
  // Look up the sales record for this user
  const currentUserSale = await supabaseAdmin
    .from("sales")
    .select("*")
    .eq("user_id", userId)
    .single();

  console.log("Sales lookup result:", { 
    found: !!currentUserSale?.data, 
    error: currentUserSale?.error?.message 
  });

  if (!currentUserSale?.data) {
    console.error("No sales record found for user_id:", userId);
    return createErrorResponse(401, "Unauthorized - No sales record");
  }
  
  if (req.method === "POST") {
    return inviteUser(req, currentUserSale.data);
  }

  if (req.method === "PATCH") {
    return patchUser(req, currentUserSale.data);
  }

  return createErrorResponse(405, "Method Not Allowed");
});
