import {
  Column,
  DataType,
  Index,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';

export type UserModelProps = {
  user_id: string;
  name: string;
  email: string;
  password: string;
  is_email_verified: boolean;
  email_verified_at: Date | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  last_login_at: Date | null;
};

@Table({ tableName: 'users', timestamps: false })
export class UserModel extends Model<UserModelProps> {
  @PrimaryKey
  @Column({ type: DataType.UUID })
  declare user_id: string;

  @Column({ allowNull: false, type: DataType.STRING(100) })
  declare name: string;

  @Index({ name: 'users_email_unique', unique: true })
  @Column({ allowNull: false, type: DataType.STRING(255) })
  declare email: string;

  @Column({ allowNull: false, type: DataType.STRING(255) })
  declare password: string;

  @Column({ allowNull: false, type: DataType.BOOLEAN, defaultValue: false })
  declare is_email_verified: boolean;

  @Column({ allowNull: true, type: DataType.DATE(3) })
  declare email_verified_at: Date | null;

  @Column({ allowNull: false, type: DataType.BOOLEAN, defaultValue: true })
  declare is_active: boolean;

  @Column({ allowNull: false, type: DataType.DATE(3) })
  declare created_at: Date;

  @Column({ allowNull: false, type: DataType.DATE(3) })
  declare updated_at: Date;

  @Column({ allowNull: true, type: DataType.DATE(3) })
  declare last_login_at: Date | null;
}
