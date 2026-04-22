"use client";

import { useState, useEffect } from "react";
import { ethers } from "ethers";
import landRegistryABI from "../../utils/landRegistryABI.json";

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS!;

const UserVerification = () => {
  const [account, setAccount] = useState<string | null>(null);
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [isRegistered, setIsRegistered] = useState<boolean>(false);
  const [isVerified, setIsVerified] = useState<boolean>(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [contract, setContract] = useState<ethers.Contract | null>(null);
  const [owner, setOwner] = useState<string | null>(null);
  const [verifyAddress, setVerifyAddress] = useState<string>(""); // Owner input for verification

  useEffect(() => {
    connectWallet();
  }, []);

  /** Connect wallet and setup contract */
  const connectWallet = async () => {
    try {
      if (!window.ethereum) return alert("Please install MetaMask!");

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const contractInstance = new ethers.Contract(
        CONTRACT_ADDRESS,
        landRegistryABI.abi,
        signer
      );

      const userAddress = await signer.getAddress();
      setAccount(userAddress);
      setContract(contractInstance);

      const contractOwner: string = await contractInstance.owner();
      setOwner(contractOwner.toLowerCase());

      fetchUserDetails(userAddress, contractInstance);
    } catch (error) {
      console.error("Error connecting wallet:", error);
    }
  };

  /** Fetch user details */
  const fetchUserDetails = async (
    userAddress: string,
    contractInstance: ethers.Contract
  ) => {
    try {
      const userDetails = await contractInstance.users(userAddress);
      if (userDetails.name && userDetails.name !== "") {
        setName(userDetails.name);
        setEmail(userDetails.email);
        setPhone(userDetails.phone);
        setIsRegistered(true);
        setIsVerified(userDetails.isVerified);
      } else {
        setIsRegistered(false);
        setIsVerified(false);
      }
    } catch (error) {
      console.error("Error fetching user details:", error);
    }
  };

  /** Handle transactions */
  const handleTransaction = async (
    action: () => Promise<any>,
    successMessage: string
  ) => {
    try {
      setLoading(successMessage);
      const tx = await action();
      await tx.wait();
      alert(`✅ ${successMessage}`);

      // Refresh connected user details
      if (account && contract) fetchUserDetails(account, contract);
    } catch (error) {
      console.error(`Transaction Failed:`, error);
      alert(`❌ ${successMessage} Failed`);
    } finally {
      setLoading(null);
    }
  };

  /** Register or update user */
  const registerOrUpdateUser = async () => {
    if (!contract) return;
    const action = () => contract.registerUser(name, email, phone);
    const message = isRegistered ? "User Updated" : "User Registered";
    await handleTransaction(action, message);
    setIsRegistered(true);
  };

  /** Owner verifies another user */
  const verifyUser = async () => {
    if (!contract || !verifyAddress) return;
    if (account?.toLowerCase() !== owner)
      return alert("⚠️ Only the contract owner can verify users!");
    if (verifyAddress.toLowerCase() === owner)
      return alert("⚠️ Owner cannot verify themselves!");

    await handleTransaction(() => contract.verifyUser(verifyAddress), "User Verified");

    // Refresh UI if the verified address is the connected wallet
    if (verifyAddress.toLowerCase() === account?.toLowerCase()) {
      fetchUserDetails(account, contract);
    }

    setVerifyAddress(""); // Reset input
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white shadow-lg rounded-lg">
      <h2 className="text-2xl font-bold mb-4">User Verification</h2>

      {account ? (
        <>
          <p className="text-gray-700 mb-2">
            <strong>Wallet:</strong> {account}
          </p>

          {!isRegistered ? (
            <div>
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2 border rounded mb-2"
              />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2 border rounded mb-2"
              />
              <input
                type="tel"
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2 border rounded mb-4"
              />
              <button
                onClick={registerOrUpdateUser}
                className="w-full p-2 bg-blue-500 text-white rounded"
                disabled={loading !== null}
              >
                {loading === "User Registered" ? "Registering..." : "Register"}
              </button>
            </div>
          ) : (
            <>
              <p>
                <strong>Name:</strong> {name}
              </p>
              <p>
                <strong>Email:</strong> {email}
              </p>
              <p>
                <strong>Phone:</strong> {phone}
              </p>
              <p
                className={
                  isVerified
                    ? "text-green-600 font-bold"
                    : "text-red-600 font-bold"
                }
              >
                {isVerified ? "✅ Verified" : "❌ Not Verified"}
              </p>

              <button
                onClick={registerOrUpdateUser}
                className="w-full p-2 bg-yellow-500 text-white rounded mb-2"
                disabled={loading !== null}
              >
                {loading === "User Updated" ? "Updating..." : "Update Profile"}
              </button>
            </>
          )}

          {/* Owner can verify other users */}
          {account?.toLowerCase() === owner && (
            <div className="mt-4">
              <input
                type="text"
                placeholder="Enter user wallet to verify"
                value={verifyAddress}
                onChange={(e) => setVerifyAddress(e.target.value)}
                className="w-full p-2 border rounded mb-2"
              />
              <button
                onClick={verifyUser}
                className="w-full p-2 bg-green-500 text-white rounded"
                disabled={loading !== null || !verifyAddress}
              >
                {loading === "User Verified" ? "Verifying..." : "Verify User"}
              </button>
            </div>
          )}
        </>
      ) : (
        <button
          onClick={connectWallet}
          className="w-full p-2 bg-gray-800 text-white rounded"
        >
          Connect Wallet
        </button>
      )}
    </div>
  );
};

export default UserVerification;
