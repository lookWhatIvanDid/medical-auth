import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAccessGuard } from '../auth/guards/jwt-access.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { MedicalRecordAccessGuard } from '../common/guards/medical-record-access.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { MedicalRecordsService } from './medical-records.service';
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';

// Guard order matters: authenticate first, then authorize by role, then by
// the ABAC doctor<->patient appointment relationship.
@Controller('medical-records/patient/:patientId')
@UseGuards(JwtAccessGuard, RolesGuard, MedicalRecordAccessGuard)
export class MedicalRecordsController {
  constructor(private readonly records: MedicalRecordsService) {}

  @Get()
  @Roles('PATIENT', 'DOCTOR', 'ADMIN')
  async list(@Param('patientId') patientId: string) {
    return this.records.findByPatient(patientId);
  }

  @Post()
  @Roles('DOCTOR')
  async create(
    @Param('patientId') patientId: string,
    @Body() dto: CreateMedicalRecordDto,
  ) {
    return this.records.create(patientId, dto);
  }
}
