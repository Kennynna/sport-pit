import {Module} from '@nestjs/common';
import {APP_GUARD} from '@nestjs/core';
import {JwtModule} from '@nestjs/jwt';
import {Guard,ProductsController,ProductsRepository} from './products.controller.js';
@Module({imports:[JwtModule.register({secret:process.env.JWT_SECRET,signOptions:{expiresIn:'2h'}})],controllers:[ProductsController],providers:[ProductsRepository,{provide:APP_GUARD,useClass:Guard}]})
export class AppModule {}
