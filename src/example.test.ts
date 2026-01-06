import { Embeddable, Embedded, Entity, MikroORM, ObjectId, PrimaryKey, Property, SerializedPrimaryKey, UnderscoreNamingStrategy } from '@mikro-orm/mongodb';

@Embeddable()
class Address {

  @Property()
  street: string;

  @Property()
  city: string;


  @Property()
  isPrimary: boolean = false;

  constructor(street: string, city: string) {
    this.street = street;
    this.city = city;
  }
}

@Entity()
class User {

  @PrimaryKey()
  _id!: ObjectId;

  @SerializedPrimaryKey()
  id!: string;

  @Property()
  name: string;

  @Property({ unique: true })
  email: string;

  @Embedded({ entity: () => Address, object: true, nullable: true })
  currentAddress?: Address;

  constructor(name: string, email: string) {
    this.name = name;
    this.email = email;
  }

}

let orm: MikroORM;

beforeAll(async () => {
  orm = await MikroORM.init({
    dbName: 'test',
    entities: [User, Address],
    debug: ['query', 'query-params'],
    namingStrategy: UnderscoreNamingStrategy,
    allowGlobalContext: true, // only for testing
  });
  await orm.schema.refreshDatabase();
});

afterAll(async () => {
  await orm.close(true);
});

test('basic CRUD example', async () => {
  orm.em.create(User, { name: 'Foo', email: 'foo', currentAddress: { city: 'some', street: '123 Main St', isPrimary: true } });
  await orm.em.flush();
  orm.em.clear();

  const user = await orm.em.findOneOrFail(User, { email: 'foo', currentAddress: { isPrimary: true } });
  expect(user.name).toBe('Foo');
  user.name = 'Bar';
  orm.em.remove(user);
  await orm.em.flush();

  const count = await orm.em.count(User, { email: 'foo' });
  expect(count).toBe(0);
});
