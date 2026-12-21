import { requireRole } from './guard';
import {
  handleCreateApplication,
  handleCreateVacancy,
  handleDeleteVacancy,
  handleListApplications,
  handleListVacancies,
  handleUpdateApplication,
  handleUpdateVacancy,
  handleValidatePromo,
  type VacancyListQuery,
} from './handler';
import {
  presentApplication,
  presentApplications,
  presentVacancies,
  presentVacancy,
} from './presenter';
import type {
  ApiResponse,
  ApplicationDTO,
  AuthSession,
  CreateApplicationInput,
  CreateVacancyInput,
  PromoValidationResult,
  UpdateApplicationInput,
  UpdateVacancyInput,
  VacancyDTO,
} from './types';

/**
 * Controller is the single entry point called by UI components.
 * Request flow: Guard -> Controller -> Handler -> Store -> Presenter
 */
export function listVacancies(
  query: VacancyListQuery = {},
  session?: AuthSession | null
): ApiResponse<VacancyDTO[]> {
  const includeNonActive = Boolean(query.includeNonActive && !requireRole(session, ['admin']));
  const result = handleListVacancies({ ...query, includeNonActive });
  if (!result.ok) {
    return result;
  }
  return {
    ok: true,
    status: 200,
    data: presentVacancies(result.data),
  };
}

export function createVacancy(
  session: AuthSession | null | undefined,
  input: CreateVacancyInput
): ApiResponse<VacancyDTO> {
  const guardError = requireRole(session, ['admin']);
  if (guardError) {
    return guardError;
  }

  const result = handleCreateVacancy(input);
  if (!result.ok) {
    return result;
  }

  return {
    ok: true,
    status: 201,
    data: presentVacancy(result.data),
  };
}

export function updateVacancy(
  session: AuthSession | null | undefined,
  id: string,
  input: UpdateVacancyInput
): ApiResponse<VacancyDTO> {
  const guardError = requireRole(session, ['admin']);
  if (guardError) {
    return guardError;
  }

  const result = handleUpdateVacancy(id, input);
  if (!result.ok) {
    return result;
  }

  return {
    ok: true,
    status: 200,
    data: presentVacancy(result.data),
  };
}

export function deleteVacancy(
  session: AuthSession | null | undefined,
  id: string
): ApiResponse<{ id: string }> {
  const guardError = requireRole(session, ['admin']);
  if (guardError) {
    return guardError;
  }

  return handleDeleteVacancy(id);
}

export function validatePromoCode(rawCode: string): ApiResponse<PromoValidationResult> {
  return handleValidatePromo(rawCode);
}

export function submitApplication(
  session: AuthSession | null | undefined,
  input: CreateApplicationInput
): ApiResponse<ApplicationDTO> {
  const guardError = requireRole(session, ['candidate', 'admin']);
  if (guardError) return guardError;
  const result = handleCreateApplication(input);
  if (!result.ok) {
    return result;
  }

  const viewerRole = session?.role ?? 'candidate';
  return {
    ok: true,
    status: 201,
    data: presentApplication(result.data, viewerRole),
  };
}

export function listApplications(
  session: AuthSession | null | undefined,
  ownIds: string[] = []
): ApiResponse<ApplicationDTO[]> {
  if (session?.role === 'admin') {
    const guardError = requireRole(session, ['admin']);
    if (guardError) return guardError;
  }
  const result = handleListApplications();
  if (!result.ok) {
    return result;
  }

  const viewerRole = session?.role ?? 'guest';
  const visible = viewerRole === 'admin'
    ? result.data
    : session?.role === 'candidate' && !requireRole(session, ['candidate'])
      ? result.data.filter((app) => ownIds.includes(app.id))
      : [];
  return {
    ok: true,
    status: 200,
    data: presentApplications(visible, viewerRole),
  };
}

export function updateApplication(
  session: AuthSession | null | undefined,
  id: string,
  input: UpdateApplicationInput
): ApiResponse<ApplicationDTO> {
  const guardError = requireRole(session, ['admin']);
  if (guardError) {
    return guardError;
  }

  const result = handleUpdateApplication(id, input);
  if (!result.ok) {
    return result;
  }

  return {
    ok: true,
    status: 200,
    data: presentApplication(result.data, 'admin'),
  };
}
