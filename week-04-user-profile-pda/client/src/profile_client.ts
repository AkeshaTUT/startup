import { Program } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import type { UserProfile } from "../../target/types/user_profile";

export class UserProfileClient {
  constructor(private readonly program: Program<UserProfile>) {}

  getProfilePda(authority: PublicKey): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("user-profile"), authority.toBuffer()],
      this.program.programId
    );
  }

  async createProfile(authority: PublicKey, username: string, bio: string): Promise<string> {
    const [userProfile] = this.getProfilePda(authority);
    return this.program.methods
      .createProfile(username, bio)
      .accounts({ userProfile, authority } as any)
      .rpc();
  }

  async updateProfile(authority: PublicKey, username: string, bio: string): Promise<string> {
    const [userProfile] = this.getProfilePda(authority);
    return this.program.methods
      .updateProfile(username, bio)
      .accounts({ userProfile, authority } as any)
      .rpc();
  }

  async deleteProfile(authority: PublicKey): Promise<string> {
    const [userProfile] = this.getProfilePda(authority);
    return this.program.methods
      .deleteProfile()
      .accounts({ userProfile, authority } as any)
      .rpc();
  }

  async fetchProfile(authority: PublicKey) {
    const [userProfile] = this.getProfilePda(authority);
    return this.program.account.userProfile.fetchNullable(userProfile);
  }
}
