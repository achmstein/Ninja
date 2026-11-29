import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/models/branch.dart';
import 'package:ninja_app_core/network/api_client.dart';
export '../providers/branch_settings_providers.dart';

/// The branch call only a till makes: the taking-orders / taking-reservations
/// flags the shift panel flips (the shared core reads the branch list)
abstract class BranchSettingsRepository {
  Future<Branch> updateBranchSettings(int id, Map<String, dynamic> data);
}

class ApiBranchSettingsRepository implements BranchSettingsRepository {
  final ApiClient _apiClient;

  ApiBranchSettingsRepository(this._apiClient);

  @override
  Future<Branch> updateBranchSettings(int id, Map<String, dynamic> data) async {
    final response = await _apiClient.patch<Map<String, dynamic>>('$id/settings', data: data);
    return Branch.fromJson(response.data!);
  }
}

final branchSettingsRepositoryProvider = Provider<BranchSettingsRepository>((ref) {
  return ApiBranchSettingsRepository(ref.read(branchesApiProvider));
});
