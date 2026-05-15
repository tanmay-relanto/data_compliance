import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AccountsModule } from './accounts/accounts.module';
import { DealsModule } from './deals/deals.module';
import { InteractionsModule } from './interactions/interactions.module';
import { SeederModule } from './seeder/seeder.module';
import { DataCaptureModule } from './data-capture/data-capture.module';
import { TenantsModule } from './tenants/tenants.module';
import { MaskingModule } from './masking/masking.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get('DATABASE_URL'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: true,
        ssl: { rejectUnauthorized: false },
      }),
    }),
    TypeOrmModule.forFeature([]),
    AccountsModule,
    DealsModule,
    InteractionsModule,
    SeederModule,
    DataCaptureModule,
    TenantsModule,
    MaskingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }