import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import type { Request } from 'express';
import { DB, type Database } from '../../db/db.module';
import { appointments } from '../../db/schema';
import type { RequestUser } from '../../auth/strategies/jwt-access.strategy';

/**
 * ABAC rule: a DOCTOR may only reach a patient's MedicalRecord data if an
 * active (CONFIRMED) or COMPLETED Appointment exists between that doctor and
 * that patient. Everyone else who isn't the patient themself (or an ADMIN)
 * is rejected with 403 before any record is read or decrypted.
 */
@Injectable()
export class MedicalRecordAccessGuard implements CanActivate {
  constructor(@Inject(DB) private readonly db: Database) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user as RequestUser;
    const rawPatientId = req.params.patientId;
    const targetPatientId = Array.isArray(rawPatientId)
      ? rawPatientId[0]
      : rawPatientId;

    if (!targetPatientId) {
      throw new ForbiddenException('Missing patient identifier');
    }

    if (user.role === 'ADMIN') return true;
    if (user.role === 'PATIENT') {
      if (user.id === targetPatientId) return true;
      throw new ForbiddenException("Cannot access another patient's records");
    }

    if (user.role === 'DOCTOR') {
      const relationship = await this.db.query.appointments.findFirst({
        where: and(
          eq(appointments.doctorId, user.id),
          eq(appointments.patientId, targetPatientId),
          inArray(appointments.status, ['CONFIRMED', 'COMPLETED']),
        ),
      });
      if (relationship) return true;
      throw new ForbiddenException(
        'No active or completed appointment with this patient',
      );
    }

    throw new ForbiddenException('Access denied');
  }
}
