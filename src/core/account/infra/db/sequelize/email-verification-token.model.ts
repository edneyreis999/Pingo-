import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Index,
  Model,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import { UserModel } from './user.model';

export type EmailVerificationTokenModelProps = {
  token_id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  consumed_at: Date | null;
  created_at: Date;
};

@Table({ tableName: 'auth_email_verification_tokens', timestamps: false })
export class EmailVerificationTokenModel extends Model<EmailVerificationTokenModelProps> {
  @PrimaryKey
  @Column({ type: DataType.UUID })
  declare token_id: string;

  @ForeignKey(() => UserModel)
  @Column({ type: DataType.UUID, allowNull: false })
  declare user_id: string;

  @Index({
    name: 'auth_email_verification_tokens_token_hash_unique',
    unique: true,
  })
  @Column({ type: DataType.STRING(128), allowNull: false })
  declare token_hash: string;

  @Column({ type: DataType.DATE(3), allowNull: false })
  declare expires_at: Date;

  @Column({ type: DataType.DATE(3), allowNull: true })
  declare consumed_at: Date | null;

  @Column({ type: DataType.DATE(3), allowNull: false })
  declare created_at: Date;

  @BelongsTo(() => UserModel)
  declare user?: UserModel;
}
