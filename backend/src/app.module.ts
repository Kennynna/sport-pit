import {Module,RequestMethod,type MiddlewareConsumer,type NestModule} from '@nestjs/common';
import {APP_GUARD,HttpAdapterHost} from '@nestjs/core';
import {JwtModule} from '@nestjs/jwt';
import {loginLimit} from './login-limit.js';
import {Guard,ProductsController,ProductsRepository} from './products.controller.js';
@Module({imports:[JwtModule.register({secret:process.env.JWT_SECRET,signOptions:{expiresIn:'2h'}})],controllers:[ProductsController],providers:[ProductsRepository,{provide:APP_GUARD,useClass:Guard}]})
export class AppModule implements NestModule {
 constructor(private host:HttpAdapterHost){}
 configure(consumer:MiddlewareConsumer){
  // IP посетителя — ближайший к нам внешний адрес в X-Forwarded-For. Всё, что левее, посетитель мог дописать сам.
  this.host.httpAdapter.getInstance().set('trust proxy',['loopback','linklocal','uniquelocal']);
  consumer.apply(loginLimit()).forRoutes({path:'api/auth/login',method:RequestMethod.POST});
 }
}
