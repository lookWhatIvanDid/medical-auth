import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DB, type Database } from '../db/db.module';
import { medicalRecords } from '../db/schema';
import { CryptoService } from '../crypto/crypto.service';
import type { CreateMedicalRecordDto } from './dto/create-medical-record.dto';

export interface DecryptedMedicalRecord {
  id: string;
  appointmentId: string;
  patientId: string;
  symptoms: string;
  diagnosis: string;
  treatmentPlan: string;
  createdAt: Date;
}

@Injectable()
export class MedicalRecordsService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly crypto: CryptoService,
  ) {}

  async findByPatient(patientId: string): Promise<DecryptedMedicalRecord[]> {
    const rows = await this.db.query.medicalRecords.findMany({
      where: eq(medicalRecords.patientId, patientId),
    });
    // Decryption only ever happens here, after the ABAC guard has already
    // authorized the caller for this specific patientId.
    return rows.map((row) => ({
      ...row,
      diagnosis: this.crypto.decrypt(row.diagnosis),
      treatmentPlan: this.crypto.decrypt(row.treatmentPlan),
    }));
  }

  async create(
    patientId: string,
    dto: CreateMedicalRecordDto,
  ): Promise<{ id: string }> {
    const [record] = await this.db
      .insert(medicalRecords)
      .values({
        appointmentId: dto.appointmentId,
        patientId,
        symptoms: dto.symptoms,
        diagnosis: this.crypto.encrypt(dto.diagnosis),
        treatmentPlan: this.crypto.encrypt(dto.treatmentPlan),
      })
      .returning({ id: medicalRecords.id });
    return record;
  }
}
